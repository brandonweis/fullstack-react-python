from django.contrib import admin
from .models import Customer, LoanOffer


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
	list_display = ("id", "name", "email", "created_at")
	search_fields = ("name", "email")


@admin.register(LoanOffer)
class LoanOfferAdmin(admin.ModelAdmin):
	list_display = ("id", "customer", "loan_amount", "interest_rate", "term_months", "created_at")
	list_filter = ("term_months",)
	search_fields = ("customer__name", "customer__email")


