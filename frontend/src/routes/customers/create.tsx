import React, { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createCustomer, checkEmail, type NewCustomer } from "../../lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import axios from "axios";

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateName(name: string): string | null {
	if (name.length < 5) {
		return "Name must be at least 5 characters long";
	}
	return null;
}

function validateEmail(email: string): string | null {
	if (!emailRegex.test(email)) {
		return "Please enter a valid email address";
	}
	return null;
}

export function CreateCustomerPage() {
	const navigate = useNavigate();
	const [form, setForm] = useState<NewCustomer>({ name: "", email: "" });
	const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
	const [touched, setTouched] = useState<{ name: boolean; email: boolean }>({ name: false, email: false });
	const [emailToCheck, setEmailToCheck] = useState<string>("");
	const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const { mutateAsync, isPending, error } = useMutation({
		mutationFn: createCustomer,
		onSuccess: () => navigate({ to: "/customers/list" }),
	});

	// Check email availability with debounce
	const { data: emailCheck, isLoading: isCheckingEmail } = useQuery({
		queryKey: ["checkEmail", emailToCheck],
		queryFn: () => checkEmail(emailToCheck),
		enabled: emailToCheck.length > 0 && emailRegex.test(emailToCheck),
		retry: false,
	});

	// Debounce email checking
	useEffect(() => {
		if (debounceTimerRef.current) {
			clearTimeout(debounceTimerRef.current);
		}

		if (form.email && emailRegex.test(form.email)) {
			// Don't clear "taken" error here - let it persist until new check completes
			debounceTimerRef.current = setTimeout(() => {
				setEmailToCheck(form.email);
			}, 500); // 500ms debounce
		} else {
			setEmailToCheck("");
			// Clear "taken" error if email becomes invalid format
			setErrors((e) => {
				if (e.email === "A customer with this email already exists.") {
					return { ...e, email: undefined };
				}
				return e;
			});
		}

		return () => {
			if (debounceTimerRef.current) {
				clearTimeout(debounceTimerRef.current);
			}
		};
	}, [form.email]);

	// Update email error based on email check result
	useEffect(() => {
		if (emailCheck) {
			// Only update errors if the checked email matches the current form email
			if (emailCheck.email === form.email) {
				if (emailCheck.taken) {
					// Mark email as touched so error displays, and set the error
					setTouched((t) => ({ ...t, email: true }));
					setErrors((e) => ({ ...e, email: "A customer with this email already exists." }));
				} else if (emailCheck.available) {
					// Clear "taken" error when email is available, but check format validation
					setErrors((e) => {
						if (e.email === "A customer with this email already exists.") {
							const emailError = validateEmail(form.email);
							return { ...e, email: emailError || undefined };
						}
						return e;
					});
				}
			}
		}
	}, [emailCheck, form.email]);

	// Extract error messages from API response
	useEffect(() => {
		if (error) {
			if (axios.isAxiosError(error) && error.response?.data) {
				const errorData = error.response.data;
				const newErrors: { name?: string; email?: string } = {};

				// Handle field-specific errors from Django REST Framework
				if (errorData.email) {
					newErrors.email = Array.isArray(errorData.email) 
						? errorData.email[0] 
						: errorData.email;
				}
				if (errorData.name) {
					newErrors.name = Array.isArray(errorData.name) 
						? errorData.name[0] 
						: errorData.name;
				}

				// Handle non-field errors
				if (errorData.detail) {
					newErrors.email = errorData.detail;
				}

				if (Object.keys(newErrors).length > 0) {
					setErrors(newErrors);
					setTouched({ name: true, email: true });
				}
			}
		}
	}, [error]);

	const validateForm = (): boolean => {
		const nameError = validateName(form.name);
		const emailError = validateEmail(form.email);
		setErrors({
			name: nameError || undefined,
			email: emailError || undefined,
		});
		return !nameError && !emailError;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setTouched({ name: true, email: true });
		if (validateForm()) {
			mutateAsync(form);
		}
	};

	const handleNameChange = (value: string) => {
		setForm((f) => ({ ...f, name: value }));
		// Clear any existing errors and validate if field is touched
		if (touched.name) {
			setErrors((e) => ({ ...e, name: validateName(value) || undefined }));
		} else {
			// Clear backend errors when user starts typing
			setErrors((e) => ({ ...e, name: undefined }));
		}
	};

	const handleEmailChange = (value: string) => {
		setForm((f) => ({ ...f, email: value }));
		// Validate email format
		// Note: "taken" error will be preserved by the debounce effect until new check completes
		if (touched.email) {
			const emailFormatError = validateEmail(value);
			setErrors((e) => {
				// If there's a format error, show it (this takes priority over "taken" error)
				if (emailFormatError) {
					return { ...e, email: emailFormatError };
				}
				// Don't clear "taken" error here - let the debounce effect handle it
				// This way the error persists until the new check fires
				return e;
			});
		}
	};

	const handleBlur = (field: "name" | "email") => {
		setTouched((t) => ({ ...t, [field]: true }));
		if (field === "name") {
			setErrors((e) => ({ ...e, name: validateName(form.name) || undefined }));
		} else {
			setErrors((e) => ({ ...e, email: validateEmail(form.email) || undefined }));
		}
	};

	const isFormValid =
   !errors.name &&
   !errors.email &&
   form.name.length >= 5 &&
   emailRegex.test(form.email) &&
   (
     // Only require emailCheck.available if a valid email has been entered
     form.email.length === 0 ||
     (emailRegex.test(form.email) && emailCheck && emailCheck.available)
   );

	return (
		<div className="space-y-6">
			<h2 className="text-xl font-semibold">Create Customer</h2>
			<form className="space-y-4 max-w-md" onSubmit={handleSubmit}>
				<div>
					<label className="block text-sm font-medium mb-1">Name</label>
					<input
						className={`w-full border rounded px-3 py-2 ${
							touched.name && errors.name ? "border-red-500" : "border-gray-300"
						}`}
						value={form.name}
						onChange={(e) => handleNameChange(e.target.value)}
						onBlur={() => handleBlur("name")}
						required
					/>
					{touched.name && errors.name && (
						<p className="text-red-600 text-sm mt-1">{errors.name}</p>
					)}
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Email</label>
					<div className="relative">
						<input
							type="email"
							className={`w-full border rounded px-3 py-2 ${
								touched.email && errors.email ? "border-red-500" : "border-gray-300"
							}`}
							value={form.email}
							onChange={(e) => handleEmailChange(e.target.value)}
							onBlur={() => handleBlur("email")}
							required
						/>
						{isCheckingEmail && form.email && emailRegex.test(form.email) && (
							<div className="absolute right-3 top-1/2 -translate-y-1/2">
								<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
							</div>
						)}
					</div>
					{touched.email && errors.email && (
						<p className="text-red-600 text-sm mt-1">{errors.email}</p>
					)}
					{touched.email && !errors.email && emailCheck && emailCheck.available && form.email && emailRegex.test(form.email) && (
						<p className="text-green-600 text-sm mt-1">Email is available</p>
					)}
				</div>
				<button
					type="submit"
					disabled={isPending || !isFormValid}
					className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{isPending ? "Creating..." : "Create"}
				</button>
			</form>
			<Link to="/customers/list" className="text-blue-700 hover:underline">
				Back to list
			</Link>
		</div>
	);
}


