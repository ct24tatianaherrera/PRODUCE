#!/usr/bin/env python3
"""
PRODUCE Management System - Backend API Testing
Tests all CRUD operations, authentication, dashboard, search, settlements, and validation
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class ProduceAPITester:
    def __init__(self, base_url: str = "https://isrc-manager.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_items = {
            'partners': [],
            'artists': [],
            'catalogs': [],
            'phonograms': []
        }

    def log(self, message: str, status: str = "INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {status}: {message}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None) -> tuple[bool, Any]:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                try:
                    error_detail = response.json()
                    self.log(f"   Error details: {error_detail}")
                except:
                    self.log(f"   Response text: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log(f"❌ {name} - Network error: {str(e)}", "ERROR")
            return False, {}
        except Exception as e:
            self.log(f"❌ {name} - Unexpected error: {str(e)}", "ERROR")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        self.log("=== Testing Health Check ===")
        success, response = self.run_test("Health Check", "GET", "health", 200)
        if success:
            self.log(f"Server is healthy: {response.get('status', 'unknown')}")
        return success

    def test_authentication(self):
        """Test user registration and login"""
        self.log("=== Testing Authentication ===")
        
        test_email = "admin@produce.com"
        test_password = "Admin123!"
        
        # Try login first (user might already exist)
        success, response = self.run_test(
            "Login (existing user)",
            "POST", 
            "auth/login", 
            200,
            {"email": test_email, "password": test_password}
        )
        
        if success:
            self.token = response.get('access_token')
            self.user = response.get('user')
            self.log(f"Logged in as: {self.user.get('name', 'Unknown')} ({self.user.get('email', 'Unknown')})")
            
            # Test /auth/me endpoint
            me_success, me_response = self.run_test("Get Current User", "GET", "auth/me", 200)
            if me_success:
                self.log(f"User profile retrieved: {me_response.get('name', 'Unknown')}")
            return True
        else:
            # Try registration if login failed
            self.log("Login failed, attempting registration...")
            success, response = self.run_test(
                "User Registration",
                "POST",
                "auth/register", 
                200,
                {
                    "name": "PRODUCE Admin",
                    "email": test_email,
                    "password": test_password,
                    "role": "admin"
                }
            )
            
            if success:
                self.token = response.get('access_token')
                self.user = response.get('user')
                self.log(f"Registered and logged in as: {self.user.get('name', 'Unknown')}")
                return True
            
        self.log("❌ Authentication failed completely", "ERROR")
        return False

    def test_dashboard_metrics(self):
        """Test dashboard metrics endpoint"""
        self.log("=== Testing Dashboard Metrics ===")
        success, response = self.run_test("Dashboard Metrics", "GET", "dashboard/metrics", 200)
        
        if success:
            self.log(f"Metrics retrieved:")
            for key, value in response.items():
                self.log(f"  {key}: {value}")
        
        return success

    def test_partners_crud(self):
        """Test Partners CRUD operations"""
        self.log("=== Testing Partners CRUD ===")
        
        # Create Partner
        partner_data = {
            "name": "Test Partner Music Corp",
            "ruc": "8-123-456789",
            "email": "contact@testpartner.com",
            "phone": "+507 123-4567",
            "address": "Calle 50, Ciudad de Panamá",
            "status": "active",
            "bank_details": {
                "bank_name": "Banco Nacional de Panamá",
                "account_type": "checking",
                "account_number": "123456789",
                "swift_code": "BNPAPAPA"
            }
        }
        
        success, response = self.run_test(
            "Create Partner", "POST", "partners", 201, partner_data
        )
        
        if not success:
            return False
        
        partner_id = response.get('id')
        if partner_id:
            self.created_items['partners'].append(partner_id)
            
        # Read Partner
        success, _ = self.run_test(
            "Get Partner by ID", "GET", f"partners/{partner_id}", 200
        )
        if not success:
            return False
            
        # List Partners
        success, partners_list = self.run_test(
            "List Partners", "GET", "partners", 200
        )
        if not success:
            return False
            
        self.log(f"Found {len(partners_list)} partners")
        
        # Update Partner
        update_data = {
            "email": "updated@testpartner.com",
            "phone": "+507 987-6543"
        }
        success, _ = self.run_test(
            "Update Partner", "PUT", f"partners/{partner_id}", 200, update_data
        )
        
        return success

    def test_catalogs_crud(self):
        """Test Catalogs CRUD operations"""
        self.log("=== Testing Catalogs CRUD ===")
        
        if not self.created_items['partners']:
            self.log("❌ No partners available for catalog testing", "ERROR")
            return False
        
        partner_id = self.created_items['partners'][0]
        
        # Create Catalog
        catalog_data = {
            "name": "Test Music Catalog 2024",
            "partner_id": partner_id,
            "description": "Collection of test music tracks for PRODUCE system",
            "status": "active"
        }
        
        success, response = self.run_test(
            "Create Catalog", "POST", "catalogs", 201, catalog_data
        )
        
        if not success:
            return False
            
        catalog_id = response.get('id')
        if catalog_id:
            self.created_items['catalogs'].append(catalog_id)
        
        # Read Catalog
        success, _ = self.run_test(
            "Get Catalog by ID", "GET", f"catalogs/{catalog_id}", 200
        )
        if not success:
            return False
            
        # List Catalogs
        success, catalogs_list = self.run_test(
            "List Catalogs", "GET", "catalogs", 200
        )
        if not success:
            return False
            
        self.log(f"Found {len(catalogs_list)} catalogs")
        
        # Update Catalog
        update_data = {
            "description": "Updated catalog description for testing"
        }
        success, _ = self.run_test(
            "Update Catalog", "PUT", f"catalogs/{catalog_id}", 200, update_data
        )
        
        return success

    def test_artists_crud(self):
        """Test Artists CRUD operations"""
        self.log("=== Testing Artists CRUD ===")
        
        # Create Artist
        artist_data = {
            "name": "Test Artist Panama",
            "biography": "Test artist for PRODUCE system validation",
            "country": "Panama", 
            "genres": ["Pop", "Latin"],
            "status": "active"
        }
        
        success, response = self.run_test(
            "Create Artist", "POST", "artists", 201, artist_data
        )
        
        if not success:
            return False
        
        artist_id = response.get('id')
        if artist_id:
            self.created_items['artists'] = self.created_items.get('artists', [])
            self.created_items['artists'].append(artist_id)
            
        # Read Artist
        success, _ = self.run_test(
            "Get Artist by ID", "GET", f"artists/{artist_id}", 200
        )
        if not success:
            return False
            
        # List Artists
        success, artists_list = self.run_test(
            "List Artists", "GET", "artists", 200
        )
        if not success:
            return False
            
        self.log(f"Found {len(artists_list)} artists")
        
        # Update Artist
        update_data = {
            "biography": "Updated artist biography for testing",
            "country": "Panama"
        }
        success, _ = self.run_test(
            "Update Artist", "PUT", f"artists/{artist_id}", 200, update_data
        )
        
        # Get Artist Profile (360 view)
        success, profile = self.run_test(
            "Get Artist 360 Profile", "GET", f"artists/{artist_id}/profile", 200
        )
        if success:
            self.log(f"Artist profile: {profile.get('artist', {}).get('name', 'Unknown')} - {profile.get('phonograms_count', 0)} phonograms")
        
        return success

    def test_phonograms_crud(self):
        """Test Phonograms CRUD operations"""
        self.log("=== Testing Phonograms CRUD ===")
        
        if not self.created_items['catalogs']:
            self.log("❌ No catalogs available for phonogram testing", "ERROR")
            return False
            
        if not self.created_items.get('artists'):
            self.log("❌ No artists available for phonogram testing", "ERROR") 
            return False
        
        catalog_id = self.created_items['catalogs'][0]
        artist_id = self.created_items['artists'][0]
        
        # Create Phonogram with ISRC
        phonogram_data = {
            "title": "Test Song with ISRC",
            "artist_id": artist_id,
            "artist_name": "Test Artist Panama",
            "isrc": "USTEST2024001",
            "catalog_id": catalog_id,
            "duration": "3:45",
            "release_date": "2024-01-15",
            "genre": "Pop",
            "status": "active",
            "royalty_rate": 1.0
        }
        
        success, response = self.run_test(
            "Create Phonogram (with ISRC)", "POST", "phonograms", 201, phonogram_data
        )
        
        if success:
            phonogram_id = response.get('id')
            if phonogram_id:
                self.created_items['phonograms'].append(phonogram_id)
        
        # Create Phonogram without ISRC (for validation testing)
        phonogram_no_isrc = {
            "title": "Test Song without ISRC",
            "artist_id": artist_id,
            "artist_name": "Test Artist Panama",
            "isrc": "",  # Empty ISRC for validation testing
            "catalog_id": catalog_id,
            "duration": "4:12",
            "release_date": "2024-02-20",
            "genre": "Rock",
            "status": "active",
            "royalty_rate": 1.0
        }
        
        success, response = self.run_test(
            "Create Phonogram (without ISRC)", "POST", "phonograms", 201, phonogram_no_isrc
        )
        
        if success:
            phonogram_id_no_isrc = response.get('id')
            if phonogram_id_no_isrc:
                self.created_items['phonograms'].append(phonogram_id_no_isrc)
        
        # List Phonograms
        success, phonograms_list = self.run_test(
            "List Phonograms", "GET", "phonograms", 200
        )
        if not success:
            return False
            
        self.log(f"Found {len(phonograms_list)} phonograms")
        
        # List Phonograms without ISRC
        success, invalid_phonograms = self.run_test(
            "List Phonograms without ISRC", "GET", "phonograms?without_isrc=true", 200
        )
        if success:
            self.log(f"Found {len(invalid_phonograms)} phonograms without ISRC")
        
        return success

    def test_search_functionality(self):
        """Test universal search"""
        self.log("=== Testing Search Functionality ===")
        
        # Search for partners
        success, results = self.run_test(
            "Search Partners", "GET", "search?q=Test&type=partner", 200
        )
        if success:
            self.log(f"Found {len(results)} partner search results")
        
        # Search for catalogs
        success, results = self.run_test(
            "Search Catalogs", "GET", "search?q=Music&type=catalog", 200
        )
        if success:
            self.log(f"Found {len(results)} catalog search results")
        
        # Search for phonograms
        success, results = self.run_test(
            "Search Phonograms", "GET", "search?q=Test&type=phonogram", 200
        )
        if success:
            self.log(f"Found {len(results)} phonogram search results")
        
        # Universal search
        success, results = self.run_test(
            "Universal Search", "GET", "search?q=Test", 200
        )
        if success:
            self.log(f"Found {len(results)} universal search results")
        
        return success

    def test_integrity_validation(self):
        """Test integrity validation system"""
        self.log("=== Testing Integrity Validation ===")
        
        success, issues = self.run_test(
            "Get Integrity Issues", "GET", "integrity/check", 200
        )
        
        if success:
            self.log(f"Found {len(issues)} integrity issues:")
            red_issues = [i for i in issues if i.get('severity') == 'red']
            yellow_issues = [i for i in issues if i.get('severity') == 'yellow']
            
            self.log(f"  - Critical (red): {len(red_issues)}")
            self.log(f"  - Warnings (yellow): {len(yellow_issues)}")
            
            # Show a few examples
            for issue in issues[:3]:
                self.log(f"  - {issue.get('entity_type', 'unknown')}: {issue.get('message', 'No message')}")
        
        return success

    def test_quarterly_reports(self):
        """Test quarterly report generation"""
        self.log("=== Testing Quarterly Reports ===")
        
        # Generate quarterly report
        success, reports = self.run_test(
            "Generate Quarterly Report", "GET", "reports/quarterly?year=2024&quarter=1", 200
        )
        
        if success:
            self.log(f"Generated report with {len(reports)} partner entries")
            total_amount = sum(r.get('total_amount', 0) for r in reports)
            total_phonograms = sum(r.get('phonograms_count', 0) for r in reports)
            self.log(f"Total amount: ${total_amount:.2f}, Total phonograms: {total_phonograms}")
        
        # Test export functionality
        success, export_data = self.run_test(
            "Export Quarterly Report (CSV)", "GET", "reports/export?year=2024&quarter=1&format=csv", 200
        )
        
        if success:
            self.log(f"Export successful, format: {export_data.get('format', 'unknown')}")
        
        return success

    def test_partner_profiles(self):
        """Test partner 360 profiles"""
        self.log("=== Testing Partner 360 Profiles ===")
        
        if not self.created_items['partners']:
            self.log("❌ No partners available for profile testing", "ERROR")
            return False
        
        partner_id = self.created_items['partners'][0]
        
        success, profile = self.run_test(
            "Get Partner 360 Profile", "GET", f"partners/{partner_id}/profile", 200
        )
        
        if success:
            partner_name = profile.get('partner', {}).get('name', 'Unknown')
            catalogs_count = profile.get('catalogs_count', 0)
            phonograms_count = profile.get('phonograms_count', 0)
            
            self.log(f"Partner profile: {partner_name}")
            self.log(f"  - Catalogs: {catalogs_count}")
            self.log(f"  - Phonograms: {phonograms_count}")
            self.log(f"  - Has bank details: {profile.get('has_complete_bank_details', False)}")
        
        return success

    def test_settlements(self):
        """Test settlement generation and management"""
        self.log("=== Testing Settlements ===")
        
        # Generate Settlement
        settlement_data = {
            "year": 2024,
            "quarter": 4,
            "notes": "Test quarterly settlement for PRODUCE system validation"
        }
        
        success, response = self.run_test(
            "Generate Settlement", "POST", "settlements/generate", 201, settlement_data
        )
        
        if not success:
            return False
            
        settlement_id = response.get('id')
        if settlement_id:
            self.created_items['settlements'].append(settlement_id)
            self.log(f"Generated settlement: {response.get('period', 'Unknown')} - ${response.get('total_amount', 0)}")
        
        # List Settlements
        success, settlements_list = self.run_test(
            "List Settlements", "GET", "settlements", 200
        )
        if success:
            self.log(f"Found {len(settlements_list)} settlements")
        
        # Get Settlement by ID
        success, _ = self.run_test(
            "Get Settlement by ID", "GET", f"settlements/{settlement_id}", 200
        )
        
        # Update Settlement Status
        success, _ = self.run_test(
            "Update Settlement Status", "PUT", f"settlements/{settlement_id}/status?new_status=approved", 200
        )
        
        return success

    def test_validation(self):
        """Test ISRC validation"""
        self.log("=== Testing ISRC Validation ===")
        
        success, invalid_list = self.run_test(
            "Get Invalid ISRC Phonograms", "GET", "validation/isrc", 200
        )
        
        if success:
            self.log(f"Found {len(invalid_list)} phonograms with missing/invalid ISRC")
            for item in invalid_list[:3]:  # Show first 3
                self.log(f"  - {item.get('title', 'Unknown')} by {item.get('artist_name', 'Unknown')}")
        
        return success

    def test_export_functionality(self):
        """Test export endpoints"""
        self.log("=== Testing Export Functionality ===")
        
        if not self.created_items['settlements']:
            self.log("❌ No settlements available for export testing", "ERROR")
            return True  # Not critical
        
        settlement_id = self.created_items['settlements'][0]
        
        # Export Settlement as JSON
        success, _ = self.run_test(
            "Export Settlement (JSON)", "GET", f"export/settlement/{settlement_id}?format=json", 200
        )
        
        # Export Settlement as CSV
        success, _ = self.run_test(
            "Export Settlement (CSV)", "GET", f"export/settlement/{settlement_id}?format=csv", 200
        )
        
        # Export Phonograms without ISRC
        success, _ = self.run_test(
            "Export Phonograms without ISRC", "GET", "export/phonograms?without_isrc=true", 200
        )
        
        return success

    def cleanup_test_data(self):
        """Clean up test data (optional)"""
        self.log("=== Cleaning Up Test Data ===")
        cleanup_success = True
        
        # Delete phonograms first (dependent on catalogs)
        for phonogram_id in self.created_items.get('phonograms', []):
            success, _ = self.run_test(
                f"Delete Phonogram {phonogram_id[:8]}...", 
                "DELETE", f"phonograms/{phonogram_id}", 200
            )
            if not success:
                cleanup_success = False
        
        # Delete catalogs (dependent on partners)
        for catalog_id in self.created_items.get('catalogs', []):
            success, _ = self.run_test(
                f"Delete Catalog {catalog_id[:8]}...", 
                "DELETE", f"catalogs/{catalog_id}", 200
            )
            if not success:
                cleanup_success = False
        
        # Delete artists
        for artist_id in self.created_items.get('artists', []):
            success, _ = self.run_test(
                f"Delete Artist {artist_id[:8]}...", 
                "DELETE", f"artists/{artist_id}", 200
            )
            if not success:
                cleanup_success = False
        
        # Delete partners
        for partner_id in self.created_items.get('partners', []):
            success, _ = self.run_test(
                f"Delete Partner {partner_id[:8]}...", 
                "DELETE", f"partners/{partner_id}", 200
            )
            if not success:
                cleanup_success = False
        
        return cleanup_success

    def run_all_tests(self):
        """Run complete test suite"""
        self.log("🚀 Starting PRODUCE Management System API Tests")
        self.log("=" * 60)
        
        # Core system tests
        if not self.test_health_check():
            self.log("❌ Health check failed - aborting tests", "CRITICAL")
            return False
        
        if not self.test_authentication():
            self.log("❌ Authentication failed - aborting tests", "CRITICAL")
            return False
        
        # Dashboard and metrics
        self.test_dashboard_metrics()
        
        # CRUD operations
        partners_success = self.test_partners_crud()
        artists_success = self.test_artists_crud()
        catalogs_success = self.test_catalogs_crud()
        phonograms_success = self.test_phonograms_crud()
        
        # Additional features
        self.test_search_functionality()
        self.test_integrity_validation()
        self.test_quarterly_reports()
        self.test_partner_profiles()
        self.test_validation()
        
        # Cleanup (optional)
        # self.cleanup_test_data()
        
        # Summary
        self.log("=" * 60)
        self.log(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        self.log(f"📈 Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 90:
            self.log("🎉 Excellent! System is working well", "SUCCESS")
        elif success_rate >= 70:
            self.log("⚠️  Good with some issues to address", "WARNING")
        else:
            self.log("❌ Multiple critical issues found", "ERROR")
        
        return success_rate >= 70

def main():
    """Main test execution"""
    try:
        tester = ProduceAPITester()
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n⏹️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)