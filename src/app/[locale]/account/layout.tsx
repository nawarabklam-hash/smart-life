/** /{locale}/account/*: one centred column; each page checks the session on the server itself. */
export default function AccountLayout({ children }: LayoutProps<"/[locale]/account">) {
  return <div className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-6 lg:py-10">{children}</div>;
}
