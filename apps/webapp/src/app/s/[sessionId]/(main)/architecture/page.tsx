import { Architecture } from '@/components/architecture/Architecture';
import { getLang } from '@/lib/identity';

export default async function ArchitecturePage() {
  return <Architecture lang={await getLang()} />;
}
