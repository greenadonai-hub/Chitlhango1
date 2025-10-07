#!/usr/bin/env python3
"""
Comprehensive Backend API Tests for Chitlhango - Green Property Mozambique
Tests all authentication, contract, property, and AI integration endpoints
"""

import requests
import json
import base64
import time
from datetime import datetime
import os

# Get backend URL from frontend .env
BACKEND_URL = "https://chitlhango-moz.preview.emergentagent.com/api"

class ChitlhangoAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.test_users = {}
        self.test_contracts = {}
        self.test_properties = {}
        self.test_results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
        
    def log_result(self, test_name, success, message="", error_details=""):
        """Log test results"""
        if success:
            self.test_results["passed"] += 1
            print(f"✅ {test_name}: {message}")
        else:
            self.test_results["failed"] += 1
            self.test_results["errors"].append({
                "test": test_name,
                "message": message,
                "details": error_details
            })
            print(f"❌ {test_name}: {message}")
            if error_details:
                print(f"   Details: {error_details}")
    
    def create_sample_document_image(self):
        """Create a sample base64 encoded document image"""
        # Simple 1x1 pixel PNG in base64
        return "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAI9jU77zgAAAABJRU5ErkJggg=="
    
    def test_root_endpoint(self):
        """Test the root API endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if "Chitlhango API" in data.get("message", ""):
                    self.log_result("Root Endpoint", True, "API is accessible and responding")
                    return True
                else:
                    self.log_result("Root Endpoint", False, "Unexpected response format", str(data))
            else:
                self.log_result("Root Endpoint", False, f"HTTP {response.status_code}", response.text)
        except Exception as e:
            self.log_result("Root Endpoint", False, "Connection failed", str(e))
        return False
    
    def test_provinces_endpoint(self):
        """Test provinces endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/provinces")
            if response.status_code == 200:
                data = response.json()
                provinces = data.get("provinces", [])
                if "Maputo Cidade" in provinces and len(provinces) > 5:
                    self.log_result("Provinces Endpoint", True, f"Retrieved {len(provinces)} provinces")
                    return True
                else:
                    self.log_result("Provinces Endpoint", False, "Invalid provinces data", str(data))
            else:
                self.log_result("Provinces Endpoint", False, f"HTTP {response.status_code}", response.text)
        except Exception as e:
            self.log_result("Provinces Endpoint", False, "Request failed", str(e))
        return False
    
    def test_districts_endpoint(self):
        """Test districts endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/districts/Maputo Cidade")
            if response.status_code == 200:
                data = response.json()
                districts = data.get("districts", [])
                if len(districts) > 0:
                    self.log_result("Districts Endpoint", True, f"Retrieved {len(districts)} districts for Maputo Cidade")
                    return True
                else:
                    self.log_result("Districts Endpoint", False, "No districts returned", str(data))
            else:
                self.log_result("Districts Endpoint", False, f"HTTP {response.status_code}", response.text)
        except Exception as e:
            self.log_result("Districts Endpoint", False, "Request failed", str(e))
        return False
    
    def test_user_registration(self):
        """Test user registration for all 3 user types"""
        timestamp = str(int(time.time()))
        user_types = [
            {
                "type": "property_owner",
                "name": "António Machado",
                "email": f"antonio.machado.{timestamp}@email.com",
                "phone": f"+25884{timestamp[-7:]}",
                "password": "SecurePass123!",
                "requires_document": True
            },
            {
                "type": "intermediary", 
                "name": "Isabel Fernandes",
                "email": f"isabel.fernandes.{timestamp}@email.com",
                "phone": f"+25885{timestamp[-7:]}",
                "password": "SecurePass456!",
                "requires_document": True
            },
            {
                "type": "client",
                "name": "Pedro Nunes",
                "email": f"pedro.nunes.{timestamp}@email.com", 
                "phone": f"+25886{timestamp[-7:]}",
                "password": "SecurePass789!",
                "requires_document": False
            }
        ]
        
        all_passed = True
        
        for user_data in user_types:
            try:
                payload = {
                    "name": user_data["name"],
                    "email": user_data["email"],
                    "phone": user_data["phone"],
                    "password": user_data["password"],
                    "user_type": user_data["type"],
                    "province": "Maputo Cidade",
                    "city": "Maputo",
                    "preferred_language": "portuguese"
                }
                
                if user_data["requires_document"]:
                    payload["document_type"] = "BI"
                    payload["document_image"] = self.create_sample_document_image()
                
                response = self.session.post(f"{self.base_url}/register", json=payload)
                
                if response.status_code == 200:
                    data = response.json()
                    if "access_token" in data and "user" in data:
                        user_info = data["user"]
                        self.test_users[user_data["type"]] = {
                            "token": data["access_token"],
                            "user_id": user_info["id"],
                            "phone": user_info["phone"],
                            "contract_id": user_info.get("contract_id")
                        }
                        self.log_result(f"Registration ({user_data['type']})", True, 
                                      f"User registered successfully with ID: {user_info['id']}")
                    else:
                        self.log_result(f"Registration ({user_data['type']})", False, 
                                      "Invalid response format", str(data))
                        all_passed = False
                else:
                    self.log_result(f"Registration ({user_data['type']})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    all_passed = False
                    
            except Exception as e:
                self.log_result(f"Registration ({user_data['type']})", False, 
                              "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def test_user_login(self):
        """Test user login functionality"""
        if not self.test_users:
            self.log_result("Login Test", False, "No registered users to test login")
            return False
        
        all_passed = True
        
        for user_type, user_info in self.test_users.items():
            try:
                # Test login with phone
                login_data = {
                    "phone_or_email": user_info["phone"],
                    "password": "SecurePass123!" if user_type == "property_owner" else 
                               "SecurePass456!" if user_type == "intermediary" else "SecurePass789!"
                }
                
                response = self.session.post(f"{self.base_url}/login", json=login_data)
                
                if response.status_code == 200:
                    data = response.json()
                    if "access_token" in data and "user" in data:
                        self.log_result(f"Login ({user_type})", True, "Login successful")
                    else:
                        self.log_result(f"Login ({user_type})", False, "Invalid response format", str(data))
                        all_passed = False
                else:
                    self.log_result(f"Login ({user_type})", False, f"HTTP {response.status_code}", response.text)
                    all_passed = False
                    
            except Exception as e:
                self.log_result(f"Login ({user_type})", False, "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def test_contract_retrieval(self):
        """Test contract retrieval for registered users"""
        if not self.test_users:
            self.log_result("Contract Retrieval", False, "No registered users to test contracts")
            return False
        
        all_passed = True
        
        for user_type, user_info in self.test_users.items():
            try:
                user_id = user_info["user_id"]
                response = self.session.get(f"{self.base_url}/contracts/{user_id}")
                
                if response.status_code == 200:
                    data = response.json()
                    if "user_id" in data and "terms" in data and "contract_type" in data:
                        self.test_contracts[user_type] = {
                            "contract_id": data["id"],
                            "user_id": data["user_id"],
                            "signed": data.get("signed", False)
                        }
                        self.log_result(f"Contract Retrieval ({user_type})", True, 
                                      f"Contract retrieved successfully: {data['id']}")
                    else:
                        self.log_result(f"Contract Retrieval ({user_type})", False, 
                                      "Invalid contract format", str(data))
                        all_passed = False
                else:
                    self.log_result(f"Contract Retrieval ({user_type})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    all_passed = False
                    
            except Exception as e:
                self.log_result(f"Contract Retrieval ({user_type})", False, "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def test_contract_signing(self):
        """Test contract signing functionality"""
        if not self.test_contracts:
            self.log_result("Contract Signing", False, "No contracts to test signing")
            return False
        
        all_passed = True
        
        for user_type, contract_info in self.test_contracts.items():
            try:
                contract_id = contract_info["contract_id"]
                user_id = contract_info["user_id"]
                
                # Sign contract
                form_data = {"user_id": user_id}
                response = self.session.post(f"{self.base_url}/contracts/{contract_id}/sign", data=form_data)
                
                if response.status_code == 200:
                    data = response.json()
                    if "message" in data and "reference" in data:
                        self.log_result(f"Contract Signing ({user_type})", True, 
                                      f"Contract signed successfully: {data['reference']}")
                    else:
                        self.log_result(f"Contract Signing ({user_type})", False, 
                                      "Invalid signing response", str(data))
                        all_passed = False
                else:
                    self.log_result(f"Contract Signing ({user_type})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    all_passed = False
                    
            except Exception as e:
                self.log_result(f"Contract Signing ({user_type})", False, "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def test_property_creation(self):
        """Test property creation by property owners"""
        if "property_owner" not in self.test_users:
            self.log_result("Property Creation", False, "No property owner registered to test property creation")
            return False
        
        try:
            owner_id = self.test_users["property_owner"]["user_id"]
            
            property_data = {
                "title": "Apartamento T3 Moderno em Maputo",
                "description": "Apartamento espaçoso com 3 quartos, 2 casas de banho, sala ampla e cozinha equipada. Localizado numa zona nobre de Maputo.",
                "property_type": "apartment",
                "listing_type": "rent",
                "price": 25000.0,
                "currency": "MZN",
                "province": "Maputo Cidade",
                "district": "KaMpfumo",
                "neighborhood": "Polana",
                "address": "Avenida Julius Nyerere, 123",
                "bedrooms": 3,
                "bathrooms": 2,
                "area_sqm": 120.0,
                "condition": "new",
                "amenities": ["parking", "security", "elevator", "balcony"]
            }
            
            # Try multiple approaches due to API design issue
            
            # Approach 1: JSON body with form data (should fail due to mixed content types)
            response = self.session.post(f"{self.base_url}/properties", json=property_data, data={'owner_id': owner_id})
            
            if response.status_code != 200:
                # Approach 2: Multipart form with JSON string
                files = {
                    'property_data': (None, json.dumps(property_data), 'application/json'),
                    'owner_id': (None, owner_id)
                }
                response = self.session.post(f"{self.base_url}/properties", files=files)
            
            if response.status_code != 200:
                # Approach 3: All as form data (will likely fail due to Pydantic model expectation)
                all_form_data = property_data.copy()
                all_form_data['owner_id'] = owner_id
                all_form_data['amenities'] = ','.join(all_form_data['amenities'])
                response = self.session.post(f"{self.base_url}/properties", data=all_form_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "owner_id" in data:
                    self.test_properties["test_property"] = {
                        "property_id": data["id"],
                        "owner_id": data["owner_id"],
                        "title": data["title"]
                    }
                    self.log_result("Property Creation", True, f"Property created successfully: {data['id']}")
                    return True
                else:
                    self.log_result("Property Creation", False, "Invalid property response", str(data))
            else:
                # This is a critical API design issue
                self.log_result("Property Creation", False, 
                              "CRITICAL API DESIGN ISSUE: Endpoint expects both Pydantic model (JSON) and Form data simultaneously, which is impossible in HTTP", 
                              f"HTTP {response.status_code}: {response.text[:200]}")
                
        except Exception as e:
            self.log_result("Property Creation", False, "Request failed", str(e))
        
        return False
    
    def test_property_search(self):
        """Test property search with various filters"""
        search_scenarios = [
            {
                "name": "Basic Search",
                "params": {}
            },
            {
                "name": "Province Filter",
                "params": {"province": "Maputo Cidade"}
            },
            {
                "name": "Property Type Filter",
                "params": {"property_type": "apartment"}
            },
            {
                "name": "Price Range Filter",
                "params": {"min_price": 10000, "max_price": 50000}
            },
            {
                "name": "Bedrooms Filter",
                "params": {"bedrooms": 3}
            },
            {
                "name": "Combined Filters",
                "params": {
                    "province": "Maputo Cidade",
                    "property_type": "apartment",
                    "listing_type": "rent",
                    "min_price": 20000,
                    "max_price": 30000
                }
            }
        ]
        
        all_passed = True
        
        for scenario in search_scenarios:
            try:
                response = self.session.get(f"{self.base_url}/properties", params=scenario["params"])
                
                if response.status_code == 200:
                    data = response.json()
                    if isinstance(data, list):
                        self.log_result(f"Property Search ({scenario['name']})", True, 
                                      f"Search successful, returned {len(data)} properties")
                    else:
                        self.log_result(f"Property Search ({scenario['name']})", False, 
                                      "Invalid search response format", str(data))
                        all_passed = False
                else:
                    self.log_result(f"Property Search ({scenario['name']})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    all_passed = False
                    
            except Exception as e:
                self.log_result(f"Property Search ({scenario['name']})", False, "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def test_ai_property_description(self):
        """Test AI property description generation"""
        try:
            params = {
                "property_type": "apartment",
                "location": "Maputo, Polana",
                "bedrooms": 3,
                "price": 25000
            }
            
            response = self.session.get(f"{self.base_url}/ai/generate-description", params=params)
            
            if response.status_code == 200:
                data = response.json()
                if "description" in data and len(data["description"]) > 10:
                    self.log_result("AI Property Description", True, 
                                  f"AI description generated successfully ({len(data['description'])} chars)")
                    return True
                else:
                    self.log_result("AI Property Description", False, 
                                  "Invalid or empty description", str(data))
            else:
                self.log_result("AI Property Description", False, 
                              f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("AI Property Description", False, "Request failed", str(e))
        
        return False
    
    def test_invalid_scenarios(self):
        """Test various invalid scenarios and error handling"""
        test_cases = [
            {
                "name": "Invalid Login Credentials",
                "test": lambda: self.session.post(f"{self.base_url}/login", 
                                                json={"phone_or_email": "+258999999999", "password": "wrongpass"}),
                "expected_status": 400
            },
            {
                "name": "Duplicate User Registration",
                "test": lambda: self.session.post(f"{self.base_url}/register", 
                                                json={
                                                    "name": "Test User",
                                                    "phone": "+258843123456",  # Same as property owner
                                                    "password": "test123",
                                                    "user_type": "client"
                                                }),
                "expected_status": 400
            },
            {
                "name": "Non-existent Contract",
                "test": lambda: self.session.get(f"{self.base_url}/contracts/nonexistent_user_id"),
                "expected_status": 404
            },
            {
                "name": "Property Creation by Non-Owner",
                "test": lambda: self.session.post(f"{self.base_url}/properties", 
                                                data={
                                                    "title": "Test Property",
                                                    "description": "Test",
                                                    "property_type": "apartment",
                                                    "listing_type": "rent",
                                                    "price": 1000,
                                                    "province": "Maputo Cidade",
                                                    "district": "KaMpfumo",
                                                    "condition": "new",
                                                    "owner_id": "invalid_owner_id"
                                                }),
                "expected_status": 400
            }
        ]
        
        all_passed = True
        
        for test_case in test_cases:
            try:
                response = test_case["test"]()
                if response.status_code == test_case["expected_status"]:
                    self.log_result(f"Error Handling ({test_case['name']})", True, 
                                  f"Correctly returned HTTP {response.status_code}")
                else:
                    self.log_result(f"Error Handling ({test_case['name']})", False, 
                                  f"Expected HTTP {test_case['expected_status']}, got {response.status_code}")
                    all_passed = False
            except Exception as e:
                self.log_result(f"Error Handling ({test_case['name']})", False, "Request failed", str(e))
                all_passed = False
        
        return all_passed
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Chitlhango Backend API Tests")
        print("=" * 60)
        
        # Core connectivity tests
        if not self.test_root_endpoint():
            print("❌ Backend is not accessible. Stopping tests.")
            return self.get_summary()
        
        # Geographic data tests
        self.test_provinces_endpoint()
        self.test_districts_endpoint()
        
        # Authentication system tests
        self.test_user_registration()
        self.test_user_login()
        
        # Digital contract system tests
        self.test_contract_retrieval()
        self.test_contract_signing()
        
        # Property management tests
        self.test_property_creation()
        self.test_property_search()
        
        # AI integration tests
        self.test_ai_property_description()
        
        # Error handling tests
        self.test_invalid_scenarios()
        
        return self.get_summary()
    
    def get_summary(self):
        """Get test summary"""
        total_tests = self.test_results["passed"] + self.test_results["failed"]
        success_rate = (self.test_results["passed"] / total_tests * 100) if total_tests > 0 else 0
        
        summary = {
            "total_tests": total_tests,
            "passed": self.test_results["passed"],
            "failed": self.test_results["failed"],
            "success_rate": round(success_rate, 2),
            "errors": self.test_results["errors"]
        }
        
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {self.test_results['passed']} ✅")
        print(f"Failed: {self.test_results['failed']} ❌")
        print(f"Success Rate: {success_rate:.1f}%")
        
        if self.test_results["errors"]:
            print("\n🔍 FAILED TESTS:")
            for error in self.test_results["errors"]:
                print(f"  • {error['test']}: {error['message']}")
                if error['details']:
                    print(f"    Details: {error['details']}")
        
        return summary

if __name__ == "__main__":
    tester = ChitlhangoAPITester()
    summary = tester.run_all_tests()