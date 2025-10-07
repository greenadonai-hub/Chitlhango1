#!/usr/bin/env python3
"""
Chitlhango Phase 2 Backend Testing Suite
Testing enhanced features: location search, payment simulation, admin dashboard, favorites system
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://chitlhango-moz.preview.emergentagent.com/api"
TEST_RESULTS = []

class TestResult:
    def __init__(self, test_name: str, success: bool, message: str, details: Optional[Dict] = None):
        self.test_name = test_name
        self.success = success
        self.message = message
        self.details = details or {}
        self.timestamp = datetime.now().isoformat()

def log_test(test_name: str, success: bool, message: str, details: Optional[Dict] = None):
    """Log test result"""
    result = TestResult(test_name, success, message, details)
    TEST_RESULTS.append(result)
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} {test_name}: {message}")
    if details:
        print(f"   Details: {details}")

def make_request(method: str, endpoint: str, data: Optional[Dict] = None, params: Optional[Dict] = None, headers: Optional[Dict] = None) -> requests.Response:
    """Make HTTP request with error handling"""
    url = f"{BASE_URL}{endpoint}"
    try:
        if method.upper() == "GET":
            response = requests.get(url, params=params, headers=headers, timeout=30)
        elif method.upper() == "POST":
            response = requests.post(url, json=data, params=params, headers=headers, timeout=30)
        elif method.upper() == "PUT":
            response = requests.put(url, json=data, params=params, headers=headers, timeout=30)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
        raise

# Generate unique test data with timestamp
timestamp = str(int(time.time()))

# Test Data
TEST_USERS = {
    "property_owner": {
        "name": "João Silva",
        "email": f"joao.silva.{timestamp}@email.com",
        "phone": f"+25884{timestamp[-7:]}",
        "password": "SecurePass123",
        "user_type": "property_owner",
        "document_type": "BI",
        "document_image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
        "province": "Maputo Cidade",
        "city": "Maputo"
    },
    "intermediary": {
        "name": "Maria Santos",
        "email": f"maria.santos.{timestamp}@email.com", 
        "phone": f"+25885{timestamp[-7:]}",
        "password": "SecurePass456",
        "user_type": "intermediary",
        "document_type": "BI",
        "document_image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
        "province": "Maputo Província",
        "city": "Matola"
    },
    "client": {
        "name": "Carlos Pereira",
        "email": f"carlos.pereira.{timestamp}@email.com",
        "phone": f"+25886{timestamp[-7:]}",
        "password": "SecurePass789",
        "user_type": "client",
        "province": "Sofala",
        "city": "Beira"
    }
}

TEST_PROPERTY = {
    "title": "Vivenda Moderna em Maputo",
    "description": "Bela vivenda com 3 quartos e piscina",
    "property_type": "vivenda",
    "listing_type": "sale",
    "price": 2500000.0,
    "currency": "MZN",
    "province": "Maputo Cidade",
    "district": "KaMpfumo",
    "neighborhood": "Polana",
    "address": "Av. Julius Nyerere, 123",
    "latitude": -25.9692,
    "longitude": 32.5732,
    "bedrooms": 3,
    "bathrooms": 2,
    "area_sqm": 250.0,
    "condition": "new",
    "amenities": ["piscina", "garagem", "jardim"]
}

# Global variables to store test data
registered_users = {}
created_properties = []
signed_contracts = {}

def test_api_health():
    """Test API health and basic connectivity"""
    try:
        response = make_request("GET", "/")
        if response.status_code == 200:
            data = response.json()
            log_test("API Health Check", True, f"API is running: {data.get('message', 'OK')}")
            return True
        else:
            log_test("API Health Check", False, f"API returned status {response.status_code}")
            return False
    except Exception as e:
        log_test("API Health Check", False, f"Failed to connect to API: {str(e)}")
        return False

def test_geographic_data_enhancement():
    """Test Phase 2: Enhanced geographic data with Mozambican districts"""
    try:
        # Test provinces endpoint
        response = make_request("GET", "/provinces")
        if response.status_code == 200:
            provinces_data = response.json()
            provinces = provinces_data.get("provinces", [])
            expected_provinces = ["Maputo Cidade", "Maputo Província", "Gaza", "Inhambane", "Sofala", "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"]
            
            if len(provinces) >= 11 and all(p in provinces for p in expected_provinces):
                log_test("Geographic Data - Provinces", True, f"All {len(provinces)} Mozambican provinces available")
            else:
                log_test("Geographic Data - Provinces", False, f"Missing provinces. Got: {provinces}")
                return False
        else:
            log_test("Geographic Data - Provinces", False, f"Failed to get provinces: {response.status_code}")
            return False
        
        # Test districts for major provinces
        test_provinces = ["Maputo Cidade", "Maputo Província", "Sofala"]
        for province in test_provinces:
            response = make_request("GET", f"/districts/{province}")
            if response.status_code == 200:
                districts_data = response.json()
                districts = districts_data.get("districts", [])
                if len(districts) > 0:
                    log_test(f"Geographic Data - {province} Districts", True, f"Found {len(districts)} districts")
                else:
                    log_test(f"Geographic Data - {province} Districts", False, "No districts found")
                    return False
            else:
                log_test(f"Geographic Data - {province} Districts", False, f"Failed to get districts: {response.status_code}")
                return False
        
        return True
    except Exception as e:
        log_test("Geographic Data Enhancement", False, f"Exception: {str(e)}")
        return False

def test_user_registration_and_contracts():
    """Test user registration and contract generation for all user types"""
    global registered_users, signed_contracts
    
    for user_type, user_data in TEST_USERS.items():
        try:
            # Register user
            response = make_request("POST", "/register", user_data)
            if response.status_code == 200:
                result = response.json()
                registered_users[user_type] = {
                    "user_data": result["user"],
                    "token": result["access_token"],
                    "user_id": result["user"]["id"]
                }
                log_test(f"User Registration - {user_type}", True, f"User registered successfully")
                
                # Get and sign contract
                user_id = result["user"]["id"]
                contract_response = make_request("GET", f"/contracts/{user_id}")
                if contract_response.status_code == 200:
                    contract = contract_response.json()
                    contract_id = contract["id"]
                    
                    # Sign contract - use form data as expected by the API
                    import requests
                    sign_response = requests.post(f"{BASE_URL}/contracts/{contract_id}/sign", data={"user_id": user_id})
                    if sign_response.status_code == 200:
                        signed_contracts[user_type] = contract_id
                        log_test(f"Contract Signing - {user_type}", True, "Contract signed successfully")
                    else:
                        log_test(f"Contract Signing - {user_type}", False, f"Failed to sign contract: {sign_response.status_code}")
                        return False
                else:
                    log_test(f"Contract Retrieval - {user_type}", False, f"Failed to get contract: {contract_response.status_code}")
                    return False
            else:
                log_test(f"User Registration - {user_type}", False, f"Registration failed: {response.status_code}")
                return False
        except Exception as e:
            log_test(f"User Registration - {user_type}", False, f"Exception: {str(e)}")
            return False
    
    return True

def test_payment_simulation_system():
    """Test Phase 2: Payment simulation for Gold intermediary upgrade"""
    global registered_users
    
    if "intermediary" not in registered_users:
        log_test("Payment Simulation", False, "No intermediary user available for testing")
        return False
    
    try:
        user_id = registered_users["intermediary"]["user_id"]
        
        # Test Gold upgrade payment - correct amount (1000 MZN)
        payment_data = {
            "payment_type": "gold_upgrade",
            "amount": 1000.0,
            "payment_method": "e_mola",
            "phone_number": "+258847654321"
        }
        
        response = make_request("POST", "/payments/simulate", payment_data, params={"user_id": user_id})
        if response.status_code == 200:
            payment_result = response.json()
            if payment_result["status"] == "completed" and payment_result["amount"] == 1000.0:
                log_test("Payment Simulation - Gold Upgrade", True, "Gold upgrade payment successful")
                
                # Verify user status updated
                # We'll check this in admin stats later
            else:
                log_test("Payment Simulation - Gold Upgrade", False, f"Payment not completed properly: {payment_result}")
                return False
        else:
            log_test("Payment Simulation - Gold Upgrade", False, f"Payment failed: {response.status_code}")
            return False
        
        # Test invalid amount (should fail)
        invalid_payment = {
            "payment_type": "gold_upgrade",
            "amount": 500.0,  # Wrong amount
            "payment_method": "m_pesa",
            "phone_number": "+258847654321"
        }
        
        response = make_request("POST", "/payments/simulate", invalid_payment, params={"user_id": user_id})
        if response.status_code == 400:
            log_test("Payment Validation - Invalid Amount", True, "Correctly rejected invalid payment amount")
        else:
            log_test("Payment Validation - Invalid Amount", False, f"Should have rejected invalid amount: {response.status_code}")
            return False
        
        # Test payment method validation (both e_mola and m_pesa should work)
        for method in ["e_mola", "m_pesa"]:
            test_payment = {
                "payment_type": "gold_upgrade",
                "amount": 1000.0,
                "payment_method": method,
                "phone_number": "+258847654321"
            }
            
            response = make_request("POST", "/payments/simulate", test_payment, params={"user_id": user_id})
            if response.status_code == 200:
                log_test(f"Payment Method - {method}", True, f"Payment method {method} accepted")
            else:
                log_test(f"Payment Method - {method}", False, f"Payment method {method} rejected: {response.status_code}")
                return False
        
        # Test payment history retrieval
        response = make_request("GET", f"/payments/{user_id}")
        if response.status_code == 200:
            payments = response.json()
            if len(payments) > 0:
                log_test("Payment History", True, f"Retrieved {len(payments)} payment records")
            else:
                log_test("Payment History", False, "No payment history found")
                return False
        else:
            log_test("Payment History", False, f"Failed to get payment history: {response.status_code}")
            return False
        
        return True
    except Exception as e:
        log_test("Payment Simulation System", False, f"Exception: {str(e)}")
        return False

def test_enhanced_property_management():
    """Test Phase 2: Enhanced property management with views and favorites"""
    global registered_users, created_properties
    
    if "property_owner" not in registered_users:
        log_test("Enhanced Property Management", False, "No property owner available for testing")
        return False
    
    try:
        owner_id = registered_users["property_owner"]["user_id"]
        
        # Create property
        response = make_request("POST", "/properties", TEST_PROPERTY, params={"owner_id": owner_id})
        if response.status_code == 200:
            property_data = response.json()
            property_id = property_data["id"]
            created_properties.append(property_id)
            
            # Verify initial counters
            if property_data["views"] == 0 and property_data["favorites"] == 0:
                log_test("Property Creation - Initial Counters", True, "Property created with correct initial counters")
            else:
                log_test("Property Creation - Initial Counters", False, f"Wrong initial counters: views={property_data['views']}, favorites={property_data['favorites']}")
                return False
        else:
            log_test("Property Creation", False, f"Failed to create property: {response.status_code}")
            return False
        
        # Test individual property retrieval with view counting
        initial_response = make_request("GET", f"/properties/{property_id}")
        if initial_response.status_code == 200:
            initial_data = initial_response.json()
            initial_views = initial_data["views"]
            
            # Make another request to increment views
            second_response = make_request("GET", f"/properties/{property_id}")
            if second_response.status_code == 200:
                second_data = second_response.json()
                if second_data["views"] == initial_views + 1:
                    log_test("Property View Counting", True, f"View count incremented from {initial_views} to {second_data['views']}")
                else:
                    log_test("Property View Counting", False, f"View count not incremented properly: {initial_views} -> {second_data['views']}")
                    return False
            else:
                log_test("Property View Counting", False, f"Failed second property request: {second_response.status_code}")
                return False
        else:
            log_test("Property Retrieval", False, f"Failed to get property: {initial_response.status_code}")
            return False
        
        # Test favorite system
        if "client" in registered_users:
            client_id = registered_users["client"]["user_id"]
            
            # Add to favorites
            response = make_request("POST", f"/properties/{property_id}/favorite", params={"user_id": client_id})
            if response.status_code == 200:
                result = response.json()
                if result["favorited"] == True:
                    log_test("Property Favorite - Add", True, "Property added to favorites")
                    
                    # Verify favorite count increased
                    prop_response = make_request("GET", f"/properties/{property_id}")
                    if prop_response.status_code == 200:
                        prop_data = prop_response.json()
                        if prop_data["favorites"] > 0:
                            log_test("Property Favorite Count", True, f"Favorite count: {prop_data['favorites']}")
                        else:
                            log_test("Property Favorite Count", False, "Favorite count not incremented")
                            return False
                    
                    # Remove from favorites
                    response = make_request("POST", f"/properties/{property_id}/favorite", params={"user_id": client_id})
                    if response.status_code == 200:
                        result = response.json()
                        if result["favorited"] == False:
                            log_test("Property Favorite - Remove", True, "Property removed from favorites")
                        else:
                            log_test("Property Favorite - Remove", False, "Failed to remove from favorites")
                            return False
                    else:
                        log_test("Property Favorite - Remove", False, f"Failed to toggle favorite: {response.status_code}")
                        return False
                else:
                    log_test("Property Favorite - Add", False, "Failed to add to favorites")
                    return False
            else:
                log_test("Property Favorite System", False, f"Failed to favorite property: {response.status_code}")
                return False
        
        return True
    except Exception as e:
        log_test("Enhanced Property Management", False, f"Exception: {str(e)}")
        return False

def test_enhanced_property_search():
    """Test Phase 2: Enhanced property search with location-based features"""
    global created_properties
    
    if not created_properties:
        log_test("Enhanced Property Search", False, "No properties available for testing")
        return False
    
    try:
        # Test basic search
        response = make_request("GET", "/properties")
        if response.status_code == 200:
            properties = response.json()
            if len(properties) > 0:
                log_test("Basic Property Search", True, f"Found {len(properties)} properties")
            else:
                # Check if we have created properties but search returns empty
                if created_properties:
                    log_test("Basic Property Search", False, f"Search returned empty but {len(created_properties)} properties were created. Possible database/filtering issue.")
                else:
                    log_test("Basic Property Search", False, "No properties found and none were created")
                return False
        else:
            log_test("Basic Property Search", False, f"Search failed: {response.status_code}")
            return False
        
        # Test enhanced sorting options
        sort_options = ["created_at", "price", "views", "favorites"]
        for sort_by in sort_options:
            for sort_order in ["asc", "desc"]:
                params = {"sort_by": sort_by, "sort_order": sort_order, "limit": 5}
                response = make_request("GET", "/properties", params=params)
                if response.status_code == 200:
                    properties = response.json()
                    log_test(f"Enhanced Sorting - {sort_by} {sort_order}", True, f"Sorted by {sort_by} {sort_order}: {len(properties)} results")
                else:
                    log_test(f"Enhanced Sorting - {sort_by} {sort_order}", False, f"Sort failed: {response.status_code}")
                    return False
        
        # Test location-based search with latitude/longitude and radius
        maputo_coords = {"near_lat": -25.9692, "near_lng": 32.5732, "radius_km": 10}
        response = make_request("GET", "/properties", params=maputo_coords)
        if response.status_code == 200:
            properties = response.json()
            log_test("Location-Based Search", True, f"Found {len(properties)} properties within 10km of Maputo")
            
            # Verify distance calculation (if properties have distance_km field)
            for prop in properties:
                if "distance_km" in prop:
                    if prop["distance_km"] <= 10:
                        log_test("Distance Calculation", True, f"Property within radius: {prop['distance_km']}km")
                    else:
                        log_test("Distance Calculation", False, f"Property outside radius: {prop['distance_km']}km")
                        return False
        else:
            log_test("Location-Based Search", False, f"Location search failed: {response.status_code}")
            return False
        
        # Test combined filters
        complex_search = {
            "province": "Maputo Cidade",
            "property_type": "vivenda",
            "listing_type": "sale",
            "min_price": 1000000,
            "max_price": 5000000,
            "bedrooms": 3,
            "sort_by": "price",
            "sort_order": "asc"
        }
        response = make_request("GET", "/properties", params=complex_search)
        if response.status_code == 200:
            properties = response.json()
            log_test("Complex Search Filters", True, f"Complex search returned {len(properties)} results")
        else:
            log_test("Complex Search Filters", False, f"Complex search failed: {response.status_code}")
            return False
        
        return True
    except Exception as e:
        log_test("Enhanced Property Search", False, f"Exception: {str(e)}")
        return False

def test_admin_dashboard_apis():
    """Test Phase 2: Admin dashboard APIs"""
    try:
        # Test admin statistics
        response = make_request("GET", "/admin/stats")
        if response.status_code == 200:
            stats = response.json()
            required_fields = ["total_users", "total_properties", "total_contracts_signed", "gold_intermediaries", "revenue_this_month", "popular_provinces", "recent_activities"]
            
            missing_fields = [field for field in required_fields if field not in stats]
            if not missing_fields:
                log_test("Admin Stats API", True, f"All required fields present: users={stats['total_users']}, properties={stats['total_properties']}")
                
                # Verify data makes sense
                if stats["total_users"] >= len(TEST_USERS) and stats["total_properties"] >= len(created_properties):
                    log_test("Admin Stats Data Validation", True, "Stats data appears accurate")
                else:
                    log_test("Admin Stats Data Validation", False, f"Stats data inconsistent: users={stats['total_users']}, properties={stats['total_properties']}")
                    return False
            else:
                log_test("Admin Stats API", False, f"Missing fields: {missing_fields}")
                return False
        else:
            log_test("Admin Stats API", False, f"Stats API failed: {response.status_code}")
            return False
        
        # Test user management endpoint
        response = make_request("GET", "/admin/users", params={"limit": 10})
        if response.status_code == 200:
            users = response.json()
            if len(users) >= len(TEST_USERS):
                log_test("Admin Users API", True, f"Retrieved {len(users)} users")
                
                # Test filtering by user type
                for user_type in ["property_owner", "intermediary", "client"]:
                    response = make_request("GET", "/admin/users", params={"user_type": user_type, "limit": 10})
                    if response.status_code == 200:
                        filtered_users = response.json()
                        log_test(f"Admin Users Filter - {user_type}", True, f"Found {len(filtered_users)} {user_type}s")
                    else:
                        log_test(f"Admin Users Filter - {user_type}", False, f"Filter failed: {response.status_code}")
                        return False
            else:
                log_test("Admin Users API", False, f"Expected at least {len(TEST_USERS)} users, got {len(users)}")
                return False
        else:
            log_test("Admin Users API", False, f"Users API failed: {response.status_code}")
            return False
        
        # Test property management endpoint
        response = make_request("GET", "/admin/properties", params={"limit": 10})
        if response.status_code == 200:
            properties = response.json()
            if len(properties) >= len(created_properties):
                log_test("Admin Properties API", True, f"Retrieved {len(properties)} properties")
                
                # Test property verification system
                if created_properties:
                    property_id = created_properties[0]
                    
                    # Verify property
                    response = make_request("PUT", f"/admin/properties/{property_id}/verify", params={"verified": True})
                    if response.status_code == 200:
                        log_test("Property Verification - Approve", True, "Property verified successfully")
                        
                        # Reject property
                        response = make_request("PUT", f"/admin/properties/{property_id}/verify", params={"verified": False})
                        if response.status_code == 200:
                            log_test("Property Verification - Reject", True, "Property rejected successfully")
                        else:
                            log_test("Property Verification - Reject", False, f"Rejection failed: {response.status_code}")
                            return False
                    else:
                        log_test("Property Verification - Approve", False, f"Verification failed: {response.status_code}")
                        return False
            else:
                log_test("Admin Properties API", False, f"Expected at least {len(created_properties)} properties, got {len(properties)}")
                return False
        else:
            log_test("Admin Properties API", False, f"Properties API failed: {response.status_code}")
            return False
        
        return True
    except Exception as e:
        log_test("Admin Dashboard APIs", False, f"Exception: {str(e)}")
        return False

def run_all_tests():
    """Run all Phase 2 backend tests"""
    print("🚀 Starting Chitlhango Phase 2 Backend Testing Suite")
    print("=" * 60)
    
    # Test sequence for Phase 2 features
    tests = [
        ("API Health Check", test_api_health),
        ("Geographic Data Enhancement", test_geographic_data_enhancement),
        ("User Registration & Contracts", test_user_registration_and_contracts),
        ("Payment Simulation System", test_payment_simulation_system),
        ("Enhanced Property Management", test_enhanced_property_management),
        ("Enhanced Property Search", test_enhanced_property_search),
        ("Admin Dashboard APIs", test_admin_dashboard_apis),
    ]
    
    passed = 0
    failed = 0
    
    for test_name, test_func in tests:
        print(f"\n📋 Running: {test_name}")
        print("-" * 40)
        try:
            if test_func():
                passed += 1
            else:
                failed += 1
        except Exception as e:
            log_test(test_name, False, f"Test suite error: {str(e)}")
            failed += 1
    
    # Print summary
    print("\n" + "=" * 60)
    print("🏁 TEST SUMMARY")
    print("=" * 60)
    
    total_tests = len([r for r in TEST_RESULTS])
    passed_tests = len([r for r in TEST_RESULTS if r.success])
    failed_tests = len([r for r in TEST_RESULTS if not r.success])
    
    print(f"Total Tests: {total_tests}")
    print(f"✅ Passed: {passed_tests}")
    print(f"❌ Failed: {failed_tests}")
    print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
    
    if failed_tests > 0:
        print("\n🔍 FAILED TESTS:")
        for result in TEST_RESULTS:
            if not result.success:
                print(f"❌ {result.test_name}: {result.message}")
    
    print("\n📊 PHASE 2 FEATURES STATUS:")
    feature_status = {
        "Enhanced Property Search": any("Enhanced" in r.test_name and "Search" in r.test_name and r.success for r in TEST_RESULTS),
        "Payment Simulation": any("Payment" in r.test_name and r.success for r in TEST_RESULTS),
        "Admin Dashboard": any("Admin" in r.test_name and r.success for r in TEST_RESULTS),
        "Property Management": any("Property" in r.test_name and ("View" in r.test_name or "Favorite" in r.test_name) and r.success for r in TEST_RESULTS),
        "Geographic Data": any("Geographic" in r.test_name and r.success for r in TEST_RESULTS)
    }
    
    for feature, status in feature_status.items():
        status_icon = "✅" if status else "❌"
        print(f"{status_icon} {feature}")
    
    return passed_tests, failed_tests

if __name__ == "__main__":
    run_all_tests()