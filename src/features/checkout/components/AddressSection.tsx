"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useFormState, useWatch, type UseFormReturn } from "react-hook-form";
import { Checkbox } from "@/components/ui/Checkbox";
import { Notice } from "@/components/ui/Notice";
import { SelectField, TextField } from "@/components/ui/Field";
import { useDistricts } from "@/features/locations/hooks";
import type { Address, Governorate } from "@/lib/api/types";
import { NEW_ADDRESS, OTHER_DISTRICT, type CheckoutValues, type MapPoint } from "../schemas";
import { ChoiceCard } from "./ChoiceCard";
import { useCheckoutError } from "./use-checkout-error";

/** Leaflet weighs about 40 KB: it loads only when "New address" opens (owner's checkout spec). */
const MapPicker = dynamic(() => import("./MapPicker"), {
  ssr: false,
  loading: () => <div className="h-55 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />,
});

/** "Damascus · Mezzeh · Street 5, building 3": the saved address's second line. */
function addressLine(address: Address): string {
  const district = address.district?.name ?? address.district_other;
  return [address.governorate.name, district, address.address_line].filter(Boolean).join(" · ");
}

/**
 * "Delivery address" (owner's checkout spec, contract PlaceOrderRequest): the saved addresses as
 * cards (a governorate closed for delivery: greyed, not selectable), then "New address" with the
 * governorate, district, street, the map point and "Save this address".
 */
export function AddressSection({
  form,
  addresses,
  governorates,
  point,
  onPoint,
  pointError,
  notice,
}: {
  form: UseFormReturn<CheckoutValues>;
  addresses: Address[];
  /** Open for delivery (`for=delivery`), with their map centres. */
  governorates: Governorate[];
  point: MapPoint | null;
  onPoint: (point: MapPoint | null) => void;
  pointError?: string;
  /** GOVERNORATE_DISABLED from the server, shown as it comes. */
  notice?: string;
}) {
  const t = useTranslations("Checkout.address");
  const te = useTranslations("Checkout.errors");
  const fieldError = useCheckoutError();
  const mapHintId = useId();
  // Its own subscription: with the React Compiler, `form.formState` read through props goes stale.
  const { errors } = useFormState({ control: form.control });
  const [choice, governorateId, district, saveAddress] = useWatch({
    control: form.control,
    name: ["address", "governorate_id", "district", "save_address"],
  });
  const isNew = choice === NEW_ADDRESS;
  const districts = useDistricts(isNew && governorateId ? Number(governorateId) : undefined);
  const open = new Set(governorates.map((governorate) => governorate.id));
  const governorate = governorates.find((item) => String(item.id) === governorateId);
  const focus =
    governorate?.center_lat != null && governorate.center_lng != null ? { lat: governorate.center_lat, lng: governorate.center_lng } : null;

  return (
    <div className="flex flex-col gap-4">
      {notice ? (
        <Notice tone="danger" size="md">
          {notice}
        </Notice>
      ) : null}

      {addresses.length > 0 ? (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="sr-only">{t("saved")}</legend>
          {addresses.map((address) => {
            const closed = !open.has(address.governorate.id);
            return (
              <ChoiceCard
                key={address.id}
                value={String(address.id)}
                disabled={closed}
                title={address.label}
                description={addressLine(address)}
                end={closed ? <span className="shrink-0 text-xs font-bold text-danger">{t("unavailable")}</span> : null}
                {...form.register("address")}
              />
            );
          })}
          <ChoiceCard value={NEW_ADDRESS} title={`+ ${t("new")}`} {...form.register("address")} />
          {errors.address ? <p className="text-sm text-danger">{fieldError(errors.address)}</p> : null}
        </fieldset>
      ) : null}

      {isNew ? (
        <div className="flex flex-col gap-4">
          <SelectField
            label={t("governorate")}
            error={fieldError(errors.governorate_id)}
            {...form.register("governorate_id", {
              onChange: () => {
                form.setValue("district", "");
                // A point in the old governorate no longer fits: the customer places it again.
                onPoint(null);
              },
            })}
          >
            <option value="">{t("choose")}</option>
            {governorates.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          {governorateId ? (
            <SelectField
              label={t("district")}
              disabled={districts.isPending}
              error={fieldError(errors.district) ?? (districts.isError ? te("generic") : undefined)}
              {...form.register("district")}
            >
              <option value="">{districts.isPending ? t("loadingDistricts") : t("choose")}</option>
              {districts.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
              <option value={OTHER_DISTRICT}>{t("otherDistrict")}</option>
            </SelectField>
          ) : null}
          {district === OTHER_DISTRICT ? (
            <TextField label={t("districtOther")} error={fieldError(errors.district_other)} {...form.register("district_other")} />
          ) : null}
          <TextField
            label={t("line")}
            autoComplete="street-address"
            hint={t("lineHint")}
            error={fieldError(errors.address_line)}
            {...form.register("address_line")}
          />

          <div id="checkout-map" className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-fg">{t("map")}</p>
            <MapPicker
              focus={focus}
              point={point}
              onPick={onPoint}
              describedBy={mapHintId}
              labels={{ map: t("map"), myLocation: t("myLocation"), locating: t("locating"), locationFailed: t("locationFailed") }}
            />
            <p id={mapHintId} role={pointError ? "alert" : undefined} className={pointError ? "text-sm text-danger" : "text-sm text-fg-muted"}>
              {pointError ?? (point ? t("mapPicked") : t("mapHint"))}
            </p>
          </div>

          <Checkbox checked={saveAddress} onChange={(checked) => form.setValue("save_address", checked)}>
            {t("save")}
          </Checkbox>
          {saveAddress ? (
            <TextField
              label={t("label")}
              hint={t("labelHint")}
              maxLength={60}
              error={fieldError(errors.address_label)}
              {...form.register("address_label")}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
