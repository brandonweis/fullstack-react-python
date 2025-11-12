import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { RootLayout } from "./routes/__root";
import { CreateCustomerPage } from "./routes/customers/create";
import { ListCustomersPage } from "./routes/customers/list";
import { CreateLoanOfferPage } from "./routes/loanoffers/create";
import { LoanOffersByCustomerPage } from "./routes/loanoffers/byCustomer";
import { QueryClient } from "@tanstack/react-query";

declare module "@tanstack/react-router" {
	interface Register {
		routeTree: typeof routeTree;
	}
}

export const rootRoute = createRootRoute({
	component: () => <RootLayout />,
});

const customersCreateRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/customers/create",
	component: () => <CreateCustomerPage />,
});

const customersListRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/customers/list",
	component: () => <ListCustomersPage />,
});

const loanOfferCreateRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/loanoffers/create",
	validateSearch: (search: Record<string, unknown>) => {
		return {
			customerId: search.customerId as string | undefined,
		};
	},
	component: () => <CreateLoanOfferPage />,
});

const loanOffersByCustomerRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/loanoffers/customer/$id",
	component: () => <LoanOffersByCustomerPage />,
});

const routeTree = rootRoute.addChildren([
	customersCreateRoute,
	customersListRoute,
	loanOfferCreateRoute,
	loanOffersByCustomerRoute,
]);

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({
    routeTree,
    context: { queryClient },
  });
}


