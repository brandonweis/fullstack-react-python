from django.db import models
from decimal import Decimal
from math import pow


class Customer(models.Model):
	name = models.CharField(max_length=255)
	email = models.EmailField(unique=True)
	created_at = models.DateTimeField(auto_now_add=True)

	def __str__(self) -> str:
		return f"{self.name} <{self.email}>"


class LoanOffer(models.Model):
	customer = models.ForeignKey(
		Customer,
		on_delete=models.CASCADE,
		related_name="loan_offers",
	)
	loan_amount = models.DecimalField(max_digits=12, decimal_places=2)
	interest_rate = models.DecimalField(max_digits=5, decimal_places=2)  # percent APR
	term_months = models.PositiveIntegerField()
	monthly_payment = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
	created_at = models.DateTimeField(auto_now_add=True)

	def calculate_monthly_payment(self) -> Decimal:
		"""
		Calculate monthly payment using standard amortization formula:
		M = P * [r(1+r)^n] / [(1+r)^n - 1]
		
		Where:
		- M = monthly payment
		- P = principal (loan_amount)
		- r = monthly interest rate (interest_rate / 100 / 12)
		- n = number of payments (term_months)
		"""
		if self.term_months == 0:
			return Decimal("0.00")
		
		# Convert to Decimal for precision
		principal = Decimal(str(self.loan_amount))
		annual_rate = Decimal(str(self.interest_rate))
		monthly_rate = annual_rate / Decimal("100") / Decimal("12")
		num_payments = Decimal(str(self.term_months))
		
		# Handle zero interest rate case
		if monthly_rate == 0:
			return principal / num_payments
		
		# Calculate (1+r)^n
		one_plus_r = Decimal("1") + monthly_rate
		one_plus_r_power_n = Decimal(str(pow(float(one_plus_r), float(num_payments))))
		
		# Calculate monthly payment: P * [r(1+r)^n] / [(1+r)^n - 1]
		numerator = monthly_rate * one_plus_r_power_n
		denominator = one_plus_r_power_n - Decimal("1")
		monthly_payment = principal * (numerator / denominator)
		
		# Round to 2 decimal places
		return monthly_payment.quantize(Decimal("0.01"))

	def save(self, *args, **kwargs):
		# Calculate monthly payment before saving
		self.monthly_payment = self.calculate_monthly_payment()
		super().save(*args, **kwargs)

	def __str__(self) -> str:
		return f"Offer {self.id} for {self.customer_id}"


