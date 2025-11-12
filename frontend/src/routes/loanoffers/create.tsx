import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createLoanOffer, listCustomers, type NewLoanOffer } from "../../lib/api";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";

// Calculate monthly payment using standard loan formula
// M = P * [r(1+r)^n] / [(1+r)^n - 1]
function calculateMonthlyPayment(principal: number, annualRate: number, months: number): number {
	if (!principal || !annualRate || !months || months <= 0) {
		return 0;
	}
	const monthlyRate = annualRate / 100 / 12;
	const numerator = monthlyRate * Math.pow(1 + monthlyRate, months);
	const denominator = Math.pow(1 + monthlyRate, months) - 1;
	return principal * (numerator / denominator);
}

// --- Validation functions ---
function validateCustomer(value: number): string | null {
  if (!value || value === 0) return "Please select a customer";
  return null;
}
function validateAmount(value: string): string | null {
  const amount = parseFloat(value);
  if (!value) return "Loan amount is required";
  if (isNaN(amount) || amount <= 0) return "Enter a valid positive number";
  return null;
}
function validateRate(value: string): string | null {
  const rate = parseFloat(value);
  if (!value) return "Interest rate is required";
  if (isNaN(rate) || rate <= 0) return "Enter a valid positive rate";
  return null;
}
function validateTerm(value: number): string | null {
  if (!value || isNaN(value) || value < 1) return "Enter at least 1 month";
  return null;
}

type LoanOfferErrors = {
  customer?: string | null;
  loan_amount?: string | null;
  interest_rate?: string | null;
  term_months?: string | null;
};

export function CreateLoanOfferPage() {
	const search = useSearch({ strict: false }) as { customerId?: string };
	const customerId = search.customerId ? Number(search.customerId) : undefined;
	
	const navigate = useNavigate();
	const { data: customers } = useQuery({ queryKey: ["customers"], queryFn: listCustomers });
	const [form, setForm] = useState<NewLoanOffer>({
		customer: customerId ?? 0,
		loan_amount: "",
		interest_rate: "",
		term_months: 12,
	});

	// Update form when customerId changes (e.g., from URL navigation)
	useEffect(() => {
		if (customerId && customerId > 0) {
			setForm((f) => ({ ...f, customer: customerId }));
		}
	}, [customerId]);

	// Calculate monthly payment whenever loan fields change
	const monthlyPayment = useMemo(() => {
		const principal = parseFloat(form.loan_amount) || 0;
		const rate = parseFloat(form.interest_rate) || 0;
		const months = form.term_months || 0;
		return calculateMonthlyPayment(principal, rate, months);
	}, [form.loan_amount, form.interest_rate, form.term_months]);
	const { mutateAsync, isPending, error } = useMutation({
		mutationFn: createLoanOffer,
		onSuccess: () => {
			if (form.customer) {
				navigate({ to: "/loanoffers/customer/$id", params: { id: String(form.customer) } });
			}
		},
	});

	const [errors, setErrors] = useState<LoanOfferErrors>({});
	const [touched, setTouched] = useState({
		customer: false,
		loan_amount: false,
		interest_rate: false,
		term_months: false,
	});
	
	function validateForm(current = form): boolean {
		const newErrors: LoanOfferErrors = {
			customer: validateCustomer(current.customer),
			loan_amount: validateAmount(current.loan_amount),
			interest_rate: validateRate(current.interest_rate),
			term_months: validateTerm(current.term_months),
		};
		setErrors(newErrors);
		return !newErrors.customer && !newErrors.loan_amount && !newErrors.interest_rate && !newErrors.term_months;
	}

	function handleBlur(field: keyof LoanOfferErrors) {
		setTouched(t => ({ ...t, [field]: true }));
		validateForm();
	}

	function handleChange(field: keyof NewLoanOffer, value: any) {
		setForm(f => ({ ...f, [field]: value }));
		if (touched[field]) {
			// live validation for touched fields
			validateForm({ ...form, [field]: value });
		} else {
			setErrors(e => ({ ...e, [field]: undefined }));
		}
	}

	const isFormValid =
		!validateCustomer(form.customer) &&
		!validateAmount(form.loan_amount) &&
		!validateRate(form.interest_rate) &&
		!validateTerm(form.term_months);

	return (
		<div className="space-y-6">
			<h2 className="text-xl font-semibold">Create Loan Offer</h2>
			<form
				className="space-y-4 max-w-md"
				onSubmit={(e) => {
					e.preventDefault();
					setTouched({ customer: true, loan_amount: true, interest_rate: true, term_months: true });
					if (validateForm()) {
						mutateAsync(form);
					}
				}}
			>
				<div>
					<label className="block text-sm font-medium mb-1">Customer</label>
					<select
						className={`w-full border rounded px-3 py-2 ${touched.customer && errors.customer ? "border-red-500" : "border-gray-300"}`}
						value={form.customer}
						onChange={(e) => handleChange("customer", Number(e.target.value))}
						onBlur={() => handleBlur("customer")}
						required
					>
						<option value={0} disabled>
							Select...
						</option>
						{customers?.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name} ({c.email})
							</option>
						))}
					</select>
					{touched.customer && errors.customer && <p className="text-red-600 text-sm mt-1">{errors.customer}</p>}
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Loan Amount</label>
					<input
						className={`w-full border rounded px-3 py-2 ${touched.loan_amount && errors.loan_amount ? "border-red-500" : "border-gray-300"}`}
						value={form.loan_amount}
						onChange={(e) => handleChange("loan_amount", e.target.value)}
						onBlur={() => handleBlur("loan_amount")}
						required
					/>
					{touched.loan_amount && errors.loan_amount && <p className="text-red-600 text-sm mt-1">{errors.loan_amount}</p>}
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Interest Rate (%)</label>
					<input
						className={`w-full border rounded px-3 py-2 ${touched.interest_rate && errors.interest_rate ? "border-red-500" : "border-gray-300"}`}
						value={form.interest_rate}
						onChange={(e) => handleChange("interest_rate", e.target.value)}
						onBlur={() => handleBlur("interest_rate")}
						required
					/>
					{touched.interest_rate && errors.interest_rate && <p className="text-red-600 text-sm mt-1">{errors.interest_rate}</p>}
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Term (months)</label>
					<input
						type="number"
						min={1}
						className={`w-full border rounded px-3 py-2 ${touched.term_months && errors.term_months ? "border-red-500" : "border-gray-300"}`}
						value={form.term_months}
						onChange={(e) => handleChange("term_months", Number(e.target.value))}
						onBlur={() => handleBlur("term_months")}
						required
					/>
					{touched.term_months && errors.term_months && <p className="text-red-600 text-sm mt-1">{errors.term_months}</p>}
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Monthly Payment</label>
					<input
						type="text"
						readOnly
						className="w-full border rounded px-3 py-2 bg-gray-100 cursor-not-allowed"
						value={
							monthlyPayment > 0
								? `$${monthlyPayment.toFixed(2)}`
								: "Enter loan details to calculate"
						}
					/>
				</div>
				<button
					type="submit"
					disabled={isPending || !isFormValid}
					className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
				>
					{isPending ? "Creating..." : "Create"}
				</button>
				{error && <p className="text-red-600 text-sm mt-2">Failed to create loan offer</p>}
			</form>
			<br	/>
			<Link to="/customers/list" className="text-blue-700 hover:underline">
				Back to customers
			</Link>
		</div>
	);
}


