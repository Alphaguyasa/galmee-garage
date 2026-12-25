import { getLocale } from "next-intl/server";
import { disconnectCustomerTelegram, inviteCustomerTelegram } from "@/actions/telegram";
import { CustomerTelegram } from "@/components/galmee/customer-telegram";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { getSession } from "@/server/dal/session";
import { getCustomerTelegram } from "@/server/dal/telegram";

/** Owner and managers: is this person on Telegram, and the invitation. Nothing for staff. */
export async function CustomerTelegramCard({ customerId, phone }: { customerId: string; phone: string | null }) {
  const [links, { tenant }, locale] = await Promise.all([getCustomerTelegram(customerId), getSession(), getLocale() as Promise<Locale>]);
  if (!links) return null;
  return (
    <CustomerTelegram
      customerId={customerId}
      phone={phone}
      business={tenant.name}
      lang={locale}
      links={links.map((l) => ({ id: l.id, since: formatEthiopianDate(new Date(l.createdAt), locale) }))}
      onInvite={inviteCustomerTelegram}
      onDisconnect={disconnectCustomerTelegram}
    />
  );
}
