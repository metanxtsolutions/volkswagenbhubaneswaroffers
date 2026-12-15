import { LeadsList } from "../leads-list";

export const metadata = { title: "After-sales leads" };

export default function AfterSalesLeadsPage({ searchParams }: PageProps<"/admin/leads/after-sales">) {
  return <LeadsList segment="after_sales" searchParams={searchParams} />;
}
