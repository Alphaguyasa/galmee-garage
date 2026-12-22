import { getLocale, getTranslations } from "next-intl/server";
import { AppShell } from "@/components/app-shell";
import { BillingFrame } from "@/components/billing/billing-frame";
import { BillingBanner } from "@/components/galmee/billing-banner";
import { PhotoSync } from "@/components/photo-sync";
import { getSession } from "@/server/dal/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ profile, tenant }, tRoles, locale] = await Promise.all([getSession(), getTranslations("roles"), getLocale()]);
  const canManage = profile.role !== "staff";
  return (
    <BillingFrame tenantId={tenant.id}>
      <AppShell
        tenantName={tenant.name}
        logoUrl={tenant.logoUrl}
        userName={profile.fullName}
        roleLabel={tRoles(profile.role)}
        canManage={canManage}
        role={profile.role}
        notice={<BillingBanner lang={locale} howToPayHref={canManage ? "/subscription#pay" : undefined} />}
      >
        <PhotoSync tenantId={tenant.id} />
        {children}
      </AppShell>
    </BillingFrame>
  );
}
