import { LeadsList } from "../leads-list";

export const metadata = { title: "Sales leads" };

export default function SalesLeadsPage({ searchParams }: PageProps<"/admin/leads/sales">) {
  return <LeadsList segment="sales" searchParams={searchParams} />;
}
