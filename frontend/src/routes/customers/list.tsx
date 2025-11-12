import { useQuery } from "@tanstack/react-query";
import { listCustomers } from "../../lib/api";
import { Link } from "@tanstack/react-router";

export function ListCustomersPage() {
	const { data, isLoading, error } = useQuery({
		queryKey: ["customers"],
		queryFn: listCustomers,
	});

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-semibold">Customers</h2>
				<Link to="/customers/create" className="text-blue-700 hover:underline">
					Create Customer
				</Link>
			</div>
			{isLoading && <p>Loading...</p>}
			{error && <p className="text-red-600">Failed to load customers</p>}
			{data && (
				<div className="overflow-x-auto">
					<table className="min-w-full bg-white border">
						<thead>
							<tr className="bg-gray-100 text-left">
								<th className="p-2 border">ID</th>
								<th className="p-2 border">Name</th>
								<th className="p-2 border">Email</th>
								<th className="p-2 border">Actions</th>
							</tr>
						</thead>
						<tbody>
							{data.map((c) => (
								<tr key={c.id} className="border-t">
									<td className="p-2 border">{c.id}</td>
									<td className="p-2 border">{c.name}</td>
									<td className="p-2 border">{c.email}</td>
									<td className="p-2 border">
										<Link
											to="/loanoffers/customer/$id"
											params={{ id: String(c.id) }}
											className="text-blue-700 hover:underline mr-3"
										>
											View Offers
										</Link>
										<Link
											to="/loanoffers/create"
											search={{ customerId: String(c.id) }}
											className="text-blue-700 hover:underline ml-3"
										>
											Create Offer
										</Link>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}


