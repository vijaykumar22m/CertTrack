import requests
import sys
import json
import uuid
from datetime import datetime, timezone

class CertificateAPITester:
    def __init__(self, base_url="https://diploma-keeper.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_certificates = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        
        # Default headers
        default_headers = {'Content-Type': 'application/json'}
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'
        
        # Merge with provided headers
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                except:
                    print(f"   Response: {response.text[:200]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:500]}")

            try:
                response_data = response.json() if response.text and response.text.strip() else {}
                return success, response_data
            except:
                # Handle non-JSON responses (like HTML from root endpoint)
                return success, {"text": response.text[:200] if response.text else ""}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health check endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        return success

    def test_root_endpoint(self):
        """Test root endpoint"""
        success, response = self.run_test(
            "Root Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_register(self, email, password):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/register",
            200,
            data={"email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_login(self, email, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "api/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "api/me",
            200
        )
        if success and 'id' in response:
            self.user_id = response['id']
            return True
        return False

    def test_create_certificate(self, cert_data):
        """Test creating a certificate"""
        success, response = self.run_test(
            "Create Certificate",
            "POST",
            "api/certificates",
            200,
            data=cert_data
        )
        if success and 'id' in response:
            self.created_certificates.append(response['id'])
            return response['id']
        return None

    def test_get_certificates(self):
        """Test getting all certificates"""
        success, response = self.run_test(
            "Get All Certificates",
            "GET",
            "api/certificates",
            200
        )
        return success, response if success else []

    def test_get_certificate_by_id(self, cert_id):
        """Test getting a specific certificate"""
        success, response = self.run_test(
            "Get Certificate by ID",
            "GET",
            f"api/certificates/{cert_id}",
            200
        )
        return success

    def test_update_certificate(self, cert_id, update_data):
        """Test updating a certificate"""
        success, response = self.run_test(
            "Update Certificate",
            "PUT",
            f"api/certificates/{cert_id}",
            200,
            data=update_data
        )
        return success

    def test_delete_certificate(self, cert_id):
        """Test deleting a certificate"""
        success, response = self.run_test(
            "Delete Certificate",
            "DELETE",
            f"api/certificates/{cert_id}",
            200
        )
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, _ = self.run_test(
            "Unauthorized Access to /api/me",
            "GET",
            "api/me",
            401
        )
        
        # Restore token
        self.token = temp_token
        return success

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, _ = self.run_test(
            "Invalid Login",
            "POST",
            "api/login",
            401,
            data={"email": "invalid@test.com", "password": "wrongpassword"}
        )
        return success

    def test_duplicate_registration(self, email, password):
        """Test registering with existing email"""
        success, _ = self.run_test(
            "Duplicate Registration",
            "POST",
            "api/register",
            400,
            data={"email": email, "password": password}
        )
        return success

def main():
    print("🚀 Starting Certificate Manager API Tests")
    print("=" * 50)
    
    # Setup
    tester = CertificateAPITester()
    test_email = f"test_{datetime.now().strftime('%Y%m%d_%H%M%S')}@example.com"
    test_password = "TestPass123!"
    
    # Test basic endpoints
    print("\n📋 Testing Basic Endpoints")
    # Skip root endpoint as it serves frontend HTML
    # if not tester.test_root_endpoint():
    #     print("❌ Root endpoint failed, stopping tests")
    #     return 1
    
    if not tester.test_health_check():
        print("❌ Health check failed, stopping tests")
        return 1

    # Test authentication
    print("\n🔐 Testing Authentication")
    if not tester.test_register(test_email, test_password):
        print("❌ Registration failed, stopping tests")
        return 1

    if not tester.test_get_current_user():
        print("❌ Get current user failed, stopping tests")
        return 1

    # Test login with same credentials
    if not tester.test_login(test_email, test_password):
        print("❌ Login failed")

    # Test error cases
    print("\n🚫 Testing Error Cases")
    tester.test_invalid_login()
    tester.test_duplicate_registration(test_email, test_password)
    tester.test_unauthorized_access()

    # Test certificate CRUD operations
    print("\n📜 Testing Certificate CRUD Operations")
    
    # Create test certificate
    cert_data = {
        "name": "Test Certificate",
        "organization": "Test Organization",
        "course_name": "Test Course",
        "certificate_url": "https://example.com/cert",
        "certificate_id": "TEST123",
        "description": "This is a test certificate",
        "category": "programming",
        "completion_status": "completed",
        "start_date": "2024-01-01T00:00:00Z",
        "end_date": "2024-02-01T00:00:00Z",
        "issue_date": "2024-02-01T00:00:00Z"
    }
    
    cert_id = tester.test_create_certificate(cert_data)
    if not cert_id:
        print("❌ Certificate creation failed, stopping certificate tests")
    else:
        # Test getting certificates
        success, certificates = tester.test_get_certificates()
        if success:
            print(f"   Found {len(certificates)} certificates")
        
        # Test getting specific certificate
        tester.test_get_certificate_by_id(cert_id)
        
        # Test updating certificate
        update_data = {
            "name": "Updated Test Certificate",
            "description": "This certificate has been updated"
        }
        tester.test_update_certificate(cert_id, update_data)
        
        # Test deleting certificate
        tester.test_delete_certificate(cert_id)

    # Create another certificate for additional testing
    cert_data2 = {
        "name": "Second Test Certificate",
        "organization": "Another Organization",
        "course_name": "Advanced Course",
        "completion_status": "in-progress"
    }
    
    cert_id2 = tester.test_create_certificate(cert_data2)
    if cert_id2:
        print(f"   Created second certificate: {cert_id2}")

    # Final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())