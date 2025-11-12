import { Link, Outlet } from "@tanstack/react-router";

export function RootLayout() {
	return (
		<div className="min-h-screen">
			<header className="bg-white border-b">
				<div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
					<h1 className="font-semibold">Loan Offers SPA</h1>
					<nav className="flex gap-4 ml-8">
						<Link to="/customers/create" className="[&.active]:font-semibold hover:underline">
							Create Customer
						</Link>
						<Link to="/customers/list" className="[&.active]:font-semibold hover:underline">
							List Customers
						</Link>
						<Link to="/loanoffers/create" className="[&.active]:font-semibold hover:underline">
							Create Loan Offer
						</Link>
					</nav>
				</div>
			</header>
			<main className="mx-auto max-w-5xl px-4 py-6">
				<Outlet />
			</main>
		</div>
	);
}


