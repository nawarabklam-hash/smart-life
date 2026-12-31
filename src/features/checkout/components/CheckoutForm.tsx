"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useForm, useFormState, useWatch, type FieldPath } from "react-hook-form";
import { card } from "@/components/ui/card-styles";
import { TextField } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { useReceipt } from "@/hooks/use-receipt";
import { cartKeys } from "@/features/cart/keys";
import { useCart } from "@/features/cart/hooks";
import { useRouter } from "@/i18n/navigation";
import { ApiError, isApiError } from "@/lib/api/errors";
import type { Address, Governorate, PaymentInfo, PaymentMethod, Quote, QuoteRequest } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useQuote, usePlaceOrder, type QuoteResult } from "../hooks";
import { checkoutKeys } from "../keys";
import { checkoutSchema, insideSyria, NEW_ADDRESS, orderFormData, type CheckoutValues, type MapPoint } from "../schemas";
import { AddressSection } from "./AddressSection";
import { ExtrasSection } from "./ExtrasSection";
import { OrderSummary, type SummaryState } from "./OrderSummary";
import { PaymentSection } from "./PaymentSection";
import { Section } from "./Section";
import { useCheckoutError } from "./use-checkout-error";

type Locale = "ar" | "en";

/** The parts of the page, in order: where to scroll when something is missing. */
const PARTS = { info: "checkout-info", address: "checkout-address", payment: "checkout-payment", extras: "checkout-extras" } as const;

/** Server field names of PlaceOrderRequest that map onto our form fields. */
const FORM_FIELDS: Partial<Record<string, FieldPath<CheckoutValues>>> = {
  customer_name: "customer_name",
  customer_phone: "customer_phone",
  address_id: "address",
  governorate_id: "governorate_id",
  district_id: "district",
  district_other: "district_other",
  address_line: "address_line",
  address_label: "address_label",
  preferred_place: "preferred_place",
  notes: "notes",
  payment_method: "payment_method",
};

/** Codes that send the customer back to the cart, where the lines show what changed (SRS §5.1). */
function backToCart(error: ApiError): boolean {
  if (error.code === "ITEM_UNAVAILABLE" || error.code === "PRICE_CHANGED") return true;
  // An empty cart: VALIDATION_FAILED with details.cart (contract x-implementation-notes).
  return error.code === "VALIDATION_FAILED" && "cart" in error.details;
}

/**
 * The checkout (owner's checkout spec, TD §8.1 /checkout, contract Checkout and Orders tags).
 * One page: details, address with the map, payment, notes and coupon, then the summary and
 * "Place order". The summary is the server's quote, asked again when the governorate, the payment
 * method or the coupon changes; "Place order" sends the quote's hash, and the server checks it all
 * again. One idempotency key per order, so a double tap never makes two orders.
 *
 * Next keeps the page alive, hidden, after the customer leaves it. What they typed is kept for when
 * they come back from the cart, but once an order is placed the next one starts from a new form with
 * its own key (the server answers a used key with the old order). A saved address added by that
 * order also gives a new form, so it is the one selected.
 */
export function CheckoutForm(props: CheckoutProps) {
  const [placed, setPlaced] = useState(0);
  return <OrderForm key={`${placed}:${props.addresses.map((address) => address.id).join()}`} {...props} onPlacedAndLeft={() => setPlaced((count) => count + 1)} />;
}

type CheckoutProps = {
  user: { name: string; phone: string | null };
  addresses: Address[];
  governorates: Governorate[];
  paymentInfo: PaymentInfo;
  /** An approved trader sends no coupon (contract QuoteRequest). */
  canUseCoupon: boolean;
};

function OrderForm({ user, addresses, governorates, paymentInfo, canUseCoupon, onPlacedAndLeft }: CheckoutProps & { onPlacedAndLeft: () => void }) {
  const t = useTranslations("Checkout");
  const te = useTranslations("Checkout.errors");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const queryClient = useQueryClient();
  const fieldError = useCheckoutError();
  const cart = useCart();
  const send = usePlaceOrder();
  const receipt = useReceipt();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [coupon, setCoupon] = useState<string | null>(null);
  // Set by a press of "Place order": from then on, missing parts show their message.
  const [attempted, setAttempted] = useState(false);

  // Sham Cash is offered only with its account details (contract: shamcash null = off).
  const methods = paymentInfo.methods.filter((method) => method !== "shamcash" || paymentInfo.shamcash !== null);
  const deliverable = new Set(governorates.map((governorate) => governorate.id));
  const firstAddress =
    addresses.find((address) => address.is_default && deliverable.has(address.governorate.id)) ??
    addresses.find((address) => deliverable.has(address.governorate.id));

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer_name: user.name,
      customer_phone: user.phone ?? "",
      address: firstAddress ? String(firstAddress.id) : NEW_ADDRESS,
      governorate_id: "",
      district: "",
      district_other: "",
      address_line: "",
      save_address: false,
      address_label: "",
      // Owner, 2026-12-21: cash on delivery is chosen at first, so the summary has a total as soon
      // as there is an address; Sham Cash is the customer's own choice. A single method: that one.
      payment_method: methods.includes("cod") ? "cod" : methods.length === 1 ? (methods[0] as PaymentMethod) : "",
      preferred_place: "",
      notes: "",
    },
  });

  const [choice, governorateId, paymentMethod] = useWatch({ control: form.control, name: ["address", "governorate_id", "payment_method"] });
  const watched = useWatch({ control: form.control });
  const { errors } = useFormState({ control: form.control });
  const saved = addresses.find((address) => String(address.id) === choice);
  const isNew = choice === NEW_ADDRESS;
  const governorate = isNew
    ? (governorates.find((item) => String(item.id) === governorateId) ?? null)
    : saved
      ? { id: saved.governorate.id, name: saved.governorate.name }
      : null;
  const method = methods.includes(paymentMethod as PaymentMethod) ? (paymentMethod as PaymentMethod) : null;

  const quoteInput: QuoteRequest | null =
    governorate && method ? { governorate_id: governorate.id, payment_method: method, coupon_code: canUseCoupon ? coupon : null } : null;
  const quote = useQuote(quoteInput);
  // No governorate (a new address not filled yet): no summary at all, never the last address's one.
  const result: QuoteResult | undefined = quoteInput ? quote.data : undefined;

  // Errors from either the quote or the last send, by the code the contract gives them.
  const sendError = isApiError(send.error) ? send.error : null;
  const quoteError = isApiError(quote.error) ? quote.error : null;
  const errorWith = (code: ApiError["code"]) =>
    sendError?.code === code ? sendError.message : quoteError?.code === code ? quoteError.message : undefined;

  // What the page cannot fix here: back to the cart, to sign-in, or a fresh server render.
  // Each error is acted on once: the page comes back with its old error after the customer fixed the cart.
  const handled = useRef<ApiError | null>(null);
  useEffect(() => {
    const error = quoteError ?? sendError;
    if (!error || error === handled.current) return;
    handled.current = error;
    if (error.status === 401) {
      router.replace(links.login(links.checkout()));
    } else if (backToCart(error) && !(error === sendError && error.code === "PRICE_CHANGED")) {
      toast.add({ title: error.message || te("itemsGone"), type: "error" });
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      router.replace(links.cart());
    } else if (error.code === "TRADER_PENDING" || error.code === "GOVERNORATE_DISABLED" || error.code === "PAYMENT_METHOD_DISABLED") {
      // The server page reads the account, the governorates and the payment methods again.
      router.refresh();
    }
  }, [quoteError, sendError, router, queryClient, te]);

  // The cart must have something orderable: an empty or blocked cart goes back to the cart page.
  // Not once the order is in: the server has just emptied the cart, and the page is on its way out.
  const cartBlocked = (cart.empty || Boolean(cart.cart?.has_blocking_lines)) && send.isIdle;
  useEffect(() => {
    if (cartBlocked) router.replace(links.cart());
  }, [cartBlocked, router]);

  // The order is in: its page. An effect, so it also works when the answer came while the page was hidden.
  const orderNumber = send.data?.number;
  useEffect(() => {
    if (orderNumber) router.replace(links.checkoutSuccess(orderNumber));
  }, [orderNumber, router]);

  // Leaving the page: a placed order ends this form; a refused one leaves no old message behind.
  const onLeave = useEffectEvent(() => {
    if (send.isSuccess) onPlacedAndLeft();
    else if (send.isError) send.reset();
  });
  useLayoutEffect(() => () => onLeave(), []);

  const couponState = canUseCoupon
    ? {
        applied: coupon,
        accepted: Boolean(coupon && result && !result.couponError && result.quote.coupon),
        error: coupon ? (result?.couponError ?? errorWith("COUPON_INVALID")) : undefined,
        apply: setCoupon,
      }
    : null;

  // A point outside Syria is said at once; a missing one only after a press of "Place order".
  const pointProblem = !isNew ? null : point && !insideSyria(point) ? "outsideSyria" : !point ? "pointRequired" : null;
  const serverPointError = sendError?.fieldErrors.lat?.[0] ?? sendError?.fieldErrors.lng?.[0];
  const pointError = pointProblem === "outsideSyria" || (attempted && pointProblem) ? te(pointProblem) : serverPointError;
  const receiptMissing = method === "shamcash" && !receipt.file;
  const receiptError =
    attempted && receiptMissing ? te("receiptRequired") : (errorWith("RECEIPT_REQUIRED") ?? sendError?.fieldErrors.receipt?.[0]);

  // Every required part filled: name, phone, an address (with its point), a method, the receipt.
  const incomplete =
    !watched.customer_name?.trim() ||
    !watched.customer_phone?.trim() ||
    !choice ||
    (isNew && (!governorateId || !watched.district || !watched.address_line?.trim() || pointProblem !== null)) ||
    !method ||
    receiptMissing;

  const summary: SummaryState = result
    ? { kind: "quote", quote: result.quote, updating: quote.isFetching }
    : !governorate
      ? { kind: "needAddress" }
      : !method
        ? { kind: "needPayment" }
        : quoteError
          ? {
              kind: "error",
              message: quoteError.status === 429 ? te("throttled") : quoteError.message || t("summary.error"),
              retry: quoteError.status === 429 ? undefined : () => void quote.refetch(),
            }
          : { kind: "loading" };

  const submitMessage = !sendError
    ? undefined
    : sendError.status === 429
      ? te("throttled")
      : ["PRICE_CHANGED", "COUPON_INVALID", "GOVERNORATE_DISABLED", "PAYMENT_METHOD_DISABLED", "RECEIPT_REQUIRED", "VALIDATION_FAILED"].includes(
            sendError.code ?? "",
          ) || sendError.status === 401
        ? undefined
        : sendError.message || te("generic");

  /** Scrolls to the first part with something missing and puts the focus on its first wrong field. */
  const showFirstProblem = (problems: { info: boolean; address: boolean; payment: boolean; extras: boolean }) => {
    const part = (["info", "address", "payment", "extras"] as const).find((key) => problems[key]);
    if (!part) return;
    const section = document.getElementById(PARTS[part]);
    if (!section) return;
    // Below whatever sticks to the top (the store header, or the phone's own top bar).
    const covered = Math.max(
      0,
      ...[...document.querySelectorAll<HTMLElement>("header, [data-top-bar]")]
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.height > 0 && rect.top <= 1)
        .map((rect) => rect.bottom),
    );
    const top = section.getBoundingClientRect().top + window.scrollY - covered - 12;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    section.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus({ preventScroll: true });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (send.isPending) return;
    setAttempted(true);
    const valid = await form.trigger();
    if (!valid || pointProblem || receiptMissing) {
      const now = form.formState.errors;
      showFirstProblem({
        info: Boolean(now.customer_name || now.customer_phone),
        address: Boolean(now.address || now.governorate_id || now.district || now.district_other || now.address_line || now.address_label || pointProblem),
        payment: Boolean(now.payment_method || receiptMissing),
        extras: Boolean(now.notes || now.preferred_place),
      });
      return;
    }
    // The order goes with the hash of the summary on screen, never with an older one.
    if (!result || quote.isFetching || !quoteInput) return;

    const body = orderFormData({
      values: form.getValues(),
      idempotencyKey,
      quoteHash: result.quote.quote_hash,
      coupon: couponState?.accepted ? coupon : null,
      point,
      receipt: receipt.file,
    });
    send.mutate(body, {
      onError: (error) => {
        if (!isApiError(error)) return;
        if (error.code === "PRICE_CHANGED" && "quote" in error.details) {
          // The new prices take the summary's place; the customer confirms again with their hash.
          queryClient.setQueryData<QuoteResult>(checkoutKeys.quote(locale, quoteInput), (old) => ({
            quote: error.details.quote as Quote,
            couponError: old?.couponError,
          }));
        } else if (error.code === "COUPON_INVALID") {
          void queryClient.invalidateQueries({ queryKey: checkoutKeys.all });
        } else if (error.code === "VALIDATION_FAILED") {
          let first = true;
          for (const [field, messages] of Object.entries(error.fieldErrors)) {
            const name = FORM_FIELDS[field];
            if (!name) continue;
            form.setError(name, { type: "server", message: messages[0] }, { shouldFocus: first });
            first = false;
          }
        }
      },
    });
  };

  const sending = send.isPending || send.isSuccess;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="lg:grid lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start lg:gap-x-8">
      <div className="flex flex-col gap-4">
        <Section id={PARTS.info} number={1} title={t("info.title")}>
          <div className="flex flex-col gap-4">
            <TextField
              label={t("info.name")}
              autoComplete="name"
              maxLength={120}
              error={fieldError(errors.customer_name)}
              {...form.register("customer_name")}
            />
            <TextField
              label={t("info.phone")}
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              hint={t("info.phoneHint")}
              error={fieldError(errors.customer_phone)}
              {...form.register("customer_phone")}
            />
          </div>
        </Section>

        <Section id={PARTS.address} number={2} title={t("address.title")}>
          <AddressSection
            form={form}
            addresses={addresses}
            governorates={governorates}
            point={point}
            onPoint={setPoint}
            pointError={pointError}
            notice={errorWith("GOVERNORATE_DISABLED")}
          />
        </Section>

        <Section id={PARTS.payment} number={3} title={t("payment.title")}>
          <PaymentSection
            form={form}
            info={paymentInfo}
            methods={methods}
            total={result?.quote.total_syp}
            receipt={receipt}
            receiptError={receiptError}
            notice={errorWith("PAYMENT_METHOD_DISABLED")}
          />
        </Section>

        <section id={PARTS.extras} className={cn(card, "scroll-mt-20 px-4 py-2 lg:scroll-mt-44 lg:px-5")}>
          <ExtrasSection form={form} coupon={couponState} number={4} title={canUseCoupon ? t("extras.title") : t("extras.titleNoCoupon")} />
        </section>
      </div>

      <OrderSummary
        state={summary}
        itemCount={cart.cart?.item_count ?? null}
        cartSubtotal={cart.cart?.subtotal_syp}
        governorate={governorate?.name ?? null}
        priceChanged={sendError?.code === "PRICE_CHANGED"}
        submit={{ sending, incomplete, blocked: !result || quote.isFetching, message: submitMessage }}
      />
    </form>
  );
}
