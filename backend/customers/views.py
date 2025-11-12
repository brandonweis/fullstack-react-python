from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import Customer, LoanOffer
from .serializers import CustomerSerializer, LoanOfferSerializer


class CustomerListCreateView(generics.ListCreateAPIView):
	queryset = Customer.objects.all().order_by("id")
	serializer_class = CustomerSerializer


class LoanOfferCreateView(generics.CreateAPIView):
	queryset = LoanOffer.objects.all()
	serializer_class = LoanOfferSerializer


class CustomerLoanOffersListView(generics.ListAPIView):
	serializer_class = LoanOfferSerializer

	def get_queryset(self):
		customer_id = self.kwargs.get("id")
		customer = get_object_or_404(Customer, pk=customer_id)
		return customer.loan_offers.all().order_by("id")


class CheckEmailView(APIView):
	"""
	Check if an email is already taken.
	POST /customers/check-email
	Body: {"email": "user@example.com"}
	"""
	def post(self, request):
		email = request.data.get("email")
		
		if not email:
			return Response(
				{"error": "Email is required"},
				status=status.HTTP_400_BAD_REQUEST
			)
		
		# Basic email format validation
		if not isinstance(email, str) or "@" not in email:
			return Response(
				{"error": "Invalid email format"},
				status=status.HTTP_400_BAD_REQUEST
			)
		
		email_exists = Customer.objects.filter(email=email).exists()
		
		return Response({
			"email": email,
			"taken": email_exists,
			"available": not email_exists
		}, status=status.HTTP_200_OK)


