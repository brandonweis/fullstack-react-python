from rest_framework import serializers
from .models import Customer, LoanOffer


class CustomerSerializer(serializers.ModelSerializer):
	class Meta:
		model = Customer
		fields = ["id", "name", "email", "created_at"]
		read_only_fields = ["id", "created_at"]

	def validate_email(self, value):
		"""Check if email already exists in the database."""
		if Customer.objects.filter(email=value).exists():
			raise serializers.ValidationError("A customer with this email already exists.")
		return value


class LoanOfferSerializer(serializers.ModelSerializer):
	class Meta:
		model = LoanOffer
		fields = ["id", "customer", "loan_amount", "interest_rate", "term_months", "monthly_payment", "created_at"]
		read_only_fields = ["id", "monthly_payment", "created_at"]

	def validate_customer(self, value):
		# Frontend expects a valid customer selected (not 0 or missing)
		if not value or not isinstance(value, Customer):
			raise serializers.ValidationError("A valid customer must be selected.")
		return value

	def validate_loan_amount(self, value):
		"""Ensure loan amount is positive."""
		if value is None or value <= 0:
			raise serializers.ValidationError("Loan amount must be greater than zero.")
		return value

	def validate_interest_rate(self, value):
		"""Ensure interest rate is non-negative."""
		if value is None:
			raise serializers.ValidationError("Interest rate is required.")
		if value <= 0:
			raise serializers.ValidationError("Interest rate must be greater than zero.")
		return value

	def validate_term_months(self, value):
		"""Ensure term months is positive."""
		if value is None or not isinstance(value, int):
			raise serializers.ValidationError("Term (months) is required.")
		if value < 1:
			raise serializers.ValidationError("Term months must be greater than zero.")
		return value

	def validate(self, data):
		# Defensive: ensure all required fields are present (frontend disables the form if any field invalid)
		missing = []
		for field in ("customer", "loan_amount", "interest_rate", "term_months"):
			if data.get(field) in (None, ""):
				missing.append(field)
		if missing:
			raise serializers.ValidationError({k: "This field is required." for k in missing})
		return data


