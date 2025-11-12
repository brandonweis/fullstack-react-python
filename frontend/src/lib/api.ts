import axios from "axios";

export const api = axios.create({
	baseURL: "http://localhost:8000",
	headers: { "Content-Type": "application/json" },
});

export type Customer = {
	id: number;
	name: string;
	email: string;
	created_at: string;
};

export type NewCustomer = {
	name: string;
	email: string;
};

export type LoanOffer = {
	id: number;
	customer: number;
	loan_amount: string;
	interest_rate: string;
	term_months: number;
	monthly_payment: string;
	created_at: string;
};

export type NewLoanOffer = {
	customer: number;
	loan_amount: string;
	interest_rate: string;
	term_months: number;
};

export async function listCustomers(): Promise<Customer[]> {
	const { data } = await api.get<Customer[]>("/customers");
	return data;
}

export async function createCustomer(payload: NewCustomer): Promise<Customer> {
	const { data } = await api.post<Customer>("/customers", payload);
	return data;
}

export async function createLoanOffer(payload: NewLoanOffer): Promise<LoanOffer> {
	const { data } = await api.post<LoanOffer>("/loanoffers", payload);
	return data;
}

export async function listLoanOffersByCustomer(id: number): Promise<LoanOffer[]> {
	const { data } = await api.get<LoanOffer[]>(`/customers/${id}/loanoffers`);
	return data;
}

export type EmailCheckResponse = {
	email: string;
	taken: boolean;
	available: boolean;
};

export async function checkEmail(email: string): Promise<EmailCheckResponse> {
	const { data } = await api.post<EmailCheckResponse>("/customers/check-email", { email });
	return data;
}


