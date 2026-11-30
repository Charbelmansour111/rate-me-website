import { ConfirmedPage } from '@/components/confirmed-page';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('ar', '/confirmed');

export default function Page() {
  return <ConfirmedPage locale="ar" />;
}
