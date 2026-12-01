import Dashboard from '@/components/Dashboard';
import { readAllData, readPasesPhaseOne } from '@/lib/data-server';

export default async function Page() {
  const [initialData, pasesPhaseOne] = await Promise.all([
    readAllData(),
    readPasesPhaseOne(),
  ]);

  return (
    <Dashboard initialData={initialData} pasesPhaseOne={pasesPhaseOne} />
  );
}
