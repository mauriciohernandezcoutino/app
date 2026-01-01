#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class HENUAPITester:
    def __init__(self, base_url="https://henu-food-drinks.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f" - {response.text[:100]}"

            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_seed_data(self):
        """Test seeding initial data"""
        return self.run_test("Seed Data", "POST", "seed", 200)

    def test_categories(self):
        """Test categories endpoint"""
        return self.run_test("Get Categories", "GET", "categories", 200)

    def test_products(self):
        """Test products endpoints"""
        # Get all products
        products = self.run_test("Get All Products", "GET", "products", 200)
        
        if products and len(products) > 0:
            # Test get single product
            product_id = products[0]['id']
            self.run_test("Get Single Product", "GET", f"products/{product_id}", 200)
            
            # Test category filter
            category = products[0]['category']
            self.run_test("Get Products by Category", "GET", f"products?category={category}", 200)
        
        return products

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"test_user_{timestamp}@test.com",
            "password": "testpass123",
            "name": "Test User",
            "phone": "1234567890",
            "address": "Test Address 123"
        }
        
        result = self.run_test("User Registration", "POST", "auth/register", 200, user_data)
        if result and 'token' in result:
            self.token = result['token']
            return result['user']
        return None

    def test_admin_login(self):
        """Test admin login"""
        admin_data = {
            "email": "admin@henu.com",
            "password": "admin123"
        }
        
        result = self.run_test("Admin Login", "POST", "auth/login", 200, admin_data)
        if result and 'token' in result:
            self.admin_token = result['token']
            return result['user']
        return None

    def test_user_login(self):
        """Test regular user login"""
        # First register a user
        user = self.test_user_registration()
        if not user:
            return None
            
        # Then login with same credentials
        login_data = {
            "email": user['email'],
            "password": "testpass123"
        }
        
        result = self.run_test("User Login", "POST", "auth/login", 200, login_data)
        if result and 'token' in result:
            self.token = result['token']
            return result['user']
        return None

    def test_protected_endpoints(self):
        """Test protected endpoints with authentication"""
        if not self.token:
            self.log_test("Protected Endpoints", False, "No user token available")
            return
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Test get user profile
        self.run_test("Get User Profile", "GET", "auth/me", 200, headers=headers)
        
        # Test update profile
        update_data = {"name": "Updated Test User"}
        self.run_test("Update Profile", "PUT", "auth/profile", 200, update_data, headers=headers)

    def test_orders(self):
        """Test order creation and management"""
        if not self.token:
            self.log_test("Order Tests", False, "No user token available")
            return None
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Get products first
        products = self.run_test("Get Products for Order", "GET", "products", 200)
        if not products or len(products) == 0:
            self.log_test("Order Creation", False, "No products available")
            return None
            
        # Create order with cash payment
        order_data = {
            "items": [
                {
                    "product_id": products[0]['id'],
                    "quantity": 2
                }
            ],
            "delivery_type": "pickup",
            "payment_method": "cash",
            "notes": "Test order"
        }
        
        order_result = self.run_test("Create Order (Cash)", "POST", "orders", 200, order_data, headers=headers)
        
        if order_result and 'order' in order_result:
            order_id = order_result['order']['id']
            
            # Test get user orders
            self.run_test("Get User Orders", "GET", "orders", 200, headers=headers)
            
            # Test get specific order
            self.run_test("Get Specific Order", "GET", f"orders/{order_id}", 200, headers=headers)
            
            return order_result['order']
        
        return None

    def test_admin_products(self):
        """Test admin product management"""
        if not self.admin_token:
            self.log_test("Admin Product Tests", False, "No admin token available")
            return
            
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Create new product
        product_data = {
            "name": "Test Product",
            "description": "Test product description",
            "price": 25.50,
            "category": "frappes",
            "image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
            "available": True
        }
        
        created_product = self.run_test("Create Product", "POST", "admin/products", 200, product_data, headers=headers)
        
        if created_product and 'id' in created_product:
            product_id = created_product['id']
            
            # Update product
            update_data = {
                "name": "Updated Test Product",
                "price": 30.00
            }
            self.run_test("Update Product", "PUT", f"admin/products/{product_id}", 200, update_data, headers=headers)
            
            # Delete product
            self.run_test("Delete Product", "DELETE", f"admin/products/{product_id}", 200, headers=headers)

    def test_admin_orders(self):
        """Test admin order management"""
        if not self.admin_token:
            self.log_test("Admin Order Tests", False, "No admin token available")
            return
            
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Get all orders
        orders = self.run_test("Get All Orders (Admin)", "GET", "admin/orders", 200, headers=headers)
        
        if orders and len(orders) > 0:
            order_id = orders[0]['id']
            
            # Update order status
            self.run_test("Update Order Status", "PUT", f"admin/orders/{order_id}/status?status=confirmed", 200, headers=headers)

    def test_stripe_payment_flow(self):
        """Test Stripe payment flow (without actual payment)"""
        if not self.token:
            self.log_test("Stripe Payment Tests", False, "No user token available")
            return
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Get products first
        products = self.run_test("Get Products for Stripe Order", "GET", "products", 200)
        if not products or len(products) == 0:
            return
            
        # Create order with Stripe payment
        order_data = {
            "items": [
                {
                    "product_id": products[0]['id'],
                    "quantity": 1
                }
            ],
            "delivery_type": "delivery",
            "delivery_address": "Test Address 123",
            "payment_method": "stripe",
            "notes": "Test Stripe order"
        }
        
        order_result = self.run_test("Create Order (Stripe)", "POST", "orders", 200, order_data, headers=headers)
        
        if order_result and 'order' in order_result:
            order_id = order_result['order']['id']
            
            # Create checkout session
            checkout_data = {
                "order_id": order_id,
                "origin_url": "https://henu-food-drinks.preview.emergentagent.com"
            }
            
            checkout_result = self.run_test("Create Stripe Checkout", "POST", "payments/checkout", 200, checkout_data, headers=headers)
            
            if checkout_result and 'session_id' in checkout_result:
                session_id = checkout_result['session_id']
                
                # Check payment status (will be pending since no actual payment)
                self.run_test("Get Payment Status", "GET", f"payments/status/{session_id}", 200, headers=headers)

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting HENU API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Basic API tests
        self.test_root_endpoint()
        self.test_seed_data()
        self.test_categories()
        products = self.test_products()
        
        # Authentication tests
        admin_user = self.test_admin_login()
        user = self.test_user_login()
        self.test_protected_endpoints()
        
        # Order tests
        order = self.test_orders()
        
        # Admin tests
        if admin_user:
            self.test_admin_products()
            self.test_admin_orders()
        
        # Payment tests
        self.test_stripe_payment_flow()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Tests completed: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed. Check details above.")
            return 1

def main():
    tester = HENUAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())