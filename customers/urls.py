from django.urls import path
from .views import CustomerListCreateView, LoanOfferCreateView, CustomerLoanOffersListView, CheckEmailView

urlpatterns = [
	# POST /customers, GET /customers
	path("customers", CustomerListCreateView.as_view(), name="customers-list-create"),
	# POST /customers/check-email (body: {"email": "user@example.com"})
	path("customers/check-email", CheckEmailView.as_view(), name="check-email"),
	# POST /loanoffers
	path("loanoffers", LoanOfferCreateView.as_view(), name="loanoffers-create"),
	# GET /customers/{id}/loanoffers
	path("customers/<int:id>/loanoffers", CustomerLoanOffersListView.as_view(), name="customer-loanoffers"),
]


