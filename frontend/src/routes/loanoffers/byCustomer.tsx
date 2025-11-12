import { useQuery } from "@tanstack/react-query";
import { listLoanOffersByCustomer } from "../../lib/api";
import { Link, useParams } from "@tanstack/react-router";

export function LoanOffersByCustomerPage() {
	const params = useParams({ strict: false }) as { id?: string };
	const id = Number(params.id);
	const { data, isLoading, error } = useQuery({
		queryKey: ["loanoffers", id],
		queryFn: () => listLoanOffersByCustomer(id),
		enabled: !!id,
	});

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-semibold">Loan Offers for Customer #{id}</h2>
				<Link 
					to="/loanoffers/create" 
					search={{ customerId: String(id) }} 
					className="text-blue-700 hover:underline"
				>
					Create Offer
				</Link>
			</div>
			{isLoading && <p>Loading...</p>}
			{error && <p className="text-red-600">Failed to load offers</p>}
			{data && data.length === 0 && <p>No offers found.</p>}
			{data && data.length > 0 && (
				<div className="overflow-x-auto">
					<table className="min-w-full bg-white border">
						<thead>
							<tr className="bg-gray-100 text-left">
								<th className="p-2 border">ID</th>
								<th className="p-2 border">Amount</th>
								<th className="p-2 border">Rate</th>
								<th className="p-2 border">Term</th>
								<th className="p-2 border">Monthly</th>
								<th className="p-2 border">Created</th>
							</tr>
						</thead>
						<tbody>
							{data.map((o) => (
								<tr key={o.id} className="border-t">
                                    <td className="p-2 border">{o.id}</td>
									<td className="p-2 border">{o.loan_amount}</td>
									<td className="p-2 border">{o.interest_rate}%</td>
									<td className="p-2 border">{o.term_months}</td>
									<td className="p-2 border">{o.monthly_payment}</td>
									<td className="p-2 border">{new Date(o.created_at).toLocaleString()}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			<br	/>
			<Link to="/customers/list" className="text-blue-700 hover:underline mt-8">
				Back to customers
			</Link>
		</div>
	);
}


