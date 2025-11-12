from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from decimal import Decimal
from .models import Customer, LoanOffer


class CustomerApiTests(TestCase):
	def setUp(self):
		self.client = APIClient()

	def test_create_customer(self):
		"""Test creating a customer with valid data"""
		payload = {"name": "Alice", "email": "alice@example.com"}
		url = reverse("customers-list-create")
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_201_CREATED)
		self.assertEqual(response.data["name"], payload["name"])
		self.assertEqual(response.data["email"], payload["email"])
		self.assertIn("id", response.data)
		self.assertIn("created_at", response.data)
		self.assertTrue(Customer.objects.filter(email="alice@example.com").exists())

	def test_create_customer_duplicate_email(self):
		"""Test that creating a customer with duplicate email fails"""
		Customer.objects.create(name="Existing", email="existing@example.com")
		payload = {"name": "New", "email": "existing@example.com"}
		url = reverse("customers-list-create")
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("email", response.data)

	def test_create_customer_missing_fields(self):
		"""Test creating a customer with missing required fields"""
		# Missing email
		payload = {"name": "Alice"}
		url = reverse("customers-list-create")
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		
		# Missing name
		payload = {"email": "alice@example.com"}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

	def test_create_customer_invalid_email(self):
		"""Test creating a customer with invalid email format"""
		payload = {"name": "Alice", "email": "not-an-email"}
		url = reverse("customers-list-create")
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

	def test_list_customers(self):
		"""Test listing all customers"""
		Customer.objects.create(name="A", email="a@example.com")
		Customer.objects.create(name="B", email="b@example.com")
		url = reverse("customers-list-create")
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 2)
		# Verify customers are ordered by id
		self.assertEqual(response.data[0]["email"], "a@example.com")
		self.assertEqual(response.data[1]["email"], "b@example.com")

	def test_list_customers_empty(self):
		"""Test listing customers when none exist"""
		url = reverse("customers-list-create")
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 0)


class CheckEmailApiTests(TestCase):
	def setUp(self):
		self.client = APIClient()

	def test_check_email_available(self):
		"""Test checking an available email"""
		url = reverse("check-email")
		payload = {"email": "new@example.com"}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data["email"], "new@example.com")
		self.assertFalse(response.data["taken"])
		self.assertTrue(response.data["available"])

	def test_check_email_taken(self):
		"""Test checking a taken email"""
		Customer.objects.create(name="Existing", email="taken@example.com")
		url = reverse("check-email")
		payload = {"email": "taken@example.com"}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data["email"], "taken@example.com")
		self.assertTrue(response.data["taken"])
		self.assertFalse(response.data["available"])

	def test_check_email_missing(self):
		"""Test check-email endpoint with missing email"""
		url = reverse("check-email")
		payload = {}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("error", response.data)

	def test_check_email_invalid_format(self):
		"""Test check-email endpoint with invalid email format"""
		url = reverse("check-email")
		# Test without @
		payload = {"email": "notanemail"}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("error", response.data)
		
		# Test with non-string
		payload = {"email": 123}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class LoanOfferApiTests(TestCase):
	def setUp(self):
		self.client = APIClient()
		self.customer = Customer.objects.create(name="Charlie", email="charlie@example.com")

	def test_create_loan_offer(self):
		"""Test creating a loan offer with valid data"""
		url = reverse("loanoffers-create")
		payload = {
			"customer": self.customer.id,
			"loan_amount": "15000.00",
			"interest_rate": "4.75",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_201_CREATED)
		self.assertEqual(response.data["customer"], self.customer.id)
		self.assertEqual(response.data["loan_amount"], "15000.00")
		self.assertEqual(response.data["interest_rate"], "4.75")
		self.assertEqual(response.data["term_months"], 36)
		self.assertIn("id", response.data)
		self.assertIn("monthly_payment", response.data)
		self.assertIn("created_at", response.data)
		# Verify monthly payment is calculated
		self.assertIsNotNone(response.data["monthly_payment"])
		self.assertTrue(
			LoanOffer.objects.filter(
				customer=self.customer, loan_amount="15000.00", interest_rate="4.75", term_months=36
			).exists()
		)

	def test_create_loan_offer_monthly_payment_calculation(self):
		"""Test that monthly payment is calculated correctly"""
		url = reverse("loanoffers-create")
		# $10,000 loan at 5% APR for 12 months
		payload = {
			"customer": self.customer.id,
			"loan_amount": "10000.00",
			"interest_rate": "5.00",
			"term_months": 12,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_201_CREATED)
		# Monthly payment should be approximately $856.07
		monthly_payment = Decimal(response.data["monthly_payment"])
		self.assertGreater(monthly_payment, Decimal("856.00"))
		self.assertLess(monthly_payment, Decimal("857.00"))
		
		# Verify it's saved in the database
		loan_offer = LoanOffer.objects.get(id=response.data["id"])
		self.assertEqual(loan_offer.monthly_payment, monthly_payment)

	def test_create_loan_offer_zero_interest(self):
		"""Test that creating a loan offer with 0 interest is rejected (strictly positive)"""
		url = reverse("loanoffers-create")
		payload = {
			"customer": self.customer.id,
			"loan_amount": "12000.00",
			"interest_rate": "0.00",
			"term_months": 12,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("interest_rate", response.data)

	def test_create_loan_offer_missing_fields(self):
		"""Test creating a loan offer with missing required fields"""
		url = reverse("loanoffers-create")
		# Missing customer
		payload = {
			"loan_amount": "15000.00",
			"interest_rate": "4.75",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		
		# Missing loan_amount
		payload = {
			"customer": self.customer.id,
			"interest_rate": "4.75",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

	def test_create_loan_offer_invalid_customer(self):
		"""Test creating a loan offer with non-existent customer"""
		url = reverse("loanoffers-create")
		payload = {
			"customer": 99999,  # Non-existent customer ID
			"loan_amount": "15000.00",
			"interest_rate": "4.75",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

	def test_create_loan_offer_invalid_amounts(self):
		"""Test creating a loan offer with invalid amounts"""
		url = reverse("loanoffers-create")
		# Negative loan amount
		payload = {
			"customer": self.customer.id,
			"loan_amount": "-1000.00",
			"interest_rate": "4.75",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("loan_amount", response.data)

		# Negative interest rate
		payload = {
			"customer": self.customer.id,
			"loan_amount": "10000.00",
			"interest_rate": "-5.00",
			"term_months": 36,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("interest_rate", response.data)

		# Zero term months
		payload = {
			"customer": self.customer.id,
			"loan_amount": "10000.00",
			"interest_rate": "5.00",
			"term_months": 0,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("term_months", response.data)
		# Customer = 0
		payload = {
			"customer": 0,
			"loan_amount": "10000.00",
			"interest_rate": "5.00",
			"term_months": 12,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("customer", response.data)
		# Customer = ""
		payload["customer"] = ""
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("customer", response.data)
		# Interest rate = 0
		payload = {
			"customer": self.customer.id,
			"loan_amount": "10000.00",
			"interest_rate": "0",
			"term_months": 12,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("interest_rate", response.data)
		# Interest rate = ""
		payload["interest_rate"] = ""
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("interest_rate", response.data)
		# Loan amount = ""
		payload = {
			"customer": self.customer.id,
			"loan_amount": "",
			"interest_rate": "5.00",
			"term_months": 12,
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("loan_amount", response.data)
		# Term months = ""
		payload = {
			"customer": self.customer.id,
			"loan_amount": "10000.00",
			"interest_rate": "5.00",
			"term_months": "",
		}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("term_months", response.data)
		# Term months = -5
		payload["term_months"] = -5
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("term_months", response.data)
		# Term months = "abc" (string)
		payload["term_months"] = "abc"
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn("term_months", response.data)
		# All fields missing
		payload = {}
		response = self.client.post(url, payload, format="json")
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		for field in ("customer", "loan_amount", "interest_rate", "term_months"):
			self.assertIn(field, response.data)

	def test_list_customer_loan_offers(self):
		"""Test listing loan offers for a customer"""
		LoanOffer.objects.create(customer=self.customer, loan_amount="10000.00", interest_rate="5.50", term_months=24)
		LoanOffer.objects.create(customer=self.customer, loan_amount="20000.00", interest_rate="6.00", term_months=48)
		url = reverse("customer-loanoffers", kwargs={"id": self.customer.id})
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 2)
		# Verify they're ordered by id
		self.assertEqual(Decimal(response.data[0]["loan_amount"]), Decimal("10000.00"))
		self.assertEqual(Decimal(response.data[1]["loan_amount"]), Decimal("20000.00"))

	def test_list_customer_loan_offers_empty(self):
		"""Test listing loan offers when customer has none"""
		url = reverse("customer-loanoffers", kwargs={"id": self.customer.id})
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 0)

	def test_list_customer_loan_offers_nonexistent_customer(self):
		"""Test listing loan offers for non-existent customer"""
		url = reverse("customer-loanoffers", kwargs={"id": 99999})
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

	def test_list_customer_loan_offers_only_own_offers(self):
		"""Test that listing loan offers only returns offers for that customer"""
		other_customer = Customer.objects.create(name="Other", email="other@example.com")
		LoanOffer.objects.create(customer=self.customer, loan_amount="10000.00", interest_rate="5.50", term_months=24)
		LoanOffer.objects.create(customer=other_customer, loan_amount="20000.00", interest_rate="6.00", term_months=48)
		
		url = reverse("customer-loanoffers", kwargs={"id": self.customer.id})
		response = self.client.get(url)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(Decimal(response.data[0]["loan_amount"]), Decimal("10000.00"))


