"""
Phase 3 Feature Tests for PRODUCE Management System
Testing: ISRC validation, Notifications, Conflicts, Monthly Reports, Report Templates, PDF Export
"""
import pytest
import requests
import os
import json

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
TEST_EMAIL = "admin@produce.pa"
TEST_PASSWORD = "Admin123!"


class TestSetup:
    """Setup tests and authentication"""

    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            print(f"✓ Authenticated successfully with {TEST_EMAIL}")
            return token
        pytest.skip(f"Auth failed: {response.status_code} - {response.text}")

    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        """Headers with auth token"""
        return {
            "Authorization": f"Bearer {auth_token}",
            "Content-Type": "application/json"
        }


class TestHealthAndAuth(TestSetup):
    """Basic health and auth tests"""
    
    def test_health_endpoint(self):
        """Test health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        print("✓ Health endpoint working")
    
    def test_login_valid_credentials(self):
        """Test login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        print(f"✓ Login successful, user: {data['user'].get('name')}")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401
        print("✓ Invalid login rejected properly")


class TestDashboardMetrics(TestSetup):
    """Dashboard metrics tests"""
    
    def test_dashboard_metrics(self, headers):
        """Test dashboard metrics endpoint"""
        response = requests.get(f"{BASE_URL}/api/dashboard/metrics", headers=headers)
        assert response.status_code == 200
        data = response.json()
        # Verify metrics fields exist
        assert "total_partners" in data
        assert "total_artists" in data
        assert "total_catalogs" in data
        assert "total_phonograms" in data
        assert "phonograms_without_isrc" in data
        assert "phonograms_with_isrc" in data
        print(f"✓ Dashboard metrics: {data['total_partners']} partners, {data['total_phonograms']} phonograms")


class TestISRCValidation(TestSetup):
    """ISRC Validation endpoint tests - Phase 3 Feature"""
    
    def test_isrc_validate_available(self, headers):
        """Test ISRC validation with available code"""
        test_isrc = "USRC99999999"  # Non-existent ISRC
        response = requests.get(f"{BASE_URL}/api/isrc/validate/{test_isrc}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "is_duplicate" in data
        assert "message" in data
        # If not duplicate, should be available
        if not data.get("is_duplicate"):
            print(f"✓ ISRC {test_isrc} is available")
        else:
            print(f"✓ ISRC validation returned: {data.get('message')}")
    
    def test_isrc_validate_with_exclude_id(self, headers):
        """Test ISRC validation with exclude_id parameter"""
        test_isrc = "USRC88888888"
        exclude_id = "some-uuid-here"
        response = requests.get(f"{BASE_URL}/api/isrc/validate/{test_isrc}?exclude_id={exclude_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "is_duplicate" in data
        print(f"✓ ISRC validation with exclude_id works")


class TestConflictsEndpoint(TestSetup):
    """Conflicts detection endpoint tests - Phase 3 Feature"""
    
    def test_get_conflicts(self, headers):
        """Test conflicts endpoint"""
        response = requests.get(f"{BASE_URL}/api/conflicts", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Conflicts endpoint returned {len(data)} conflicts")
        if len(data) > 0:
            conflict = data[0]
            assert "type" in conflict
            assert conflict["type"] in ["isrc_duplicate", "title_duplicate"]
            print(f"  - First conflict type: {conflict['type']}")


class TestNotificationsEndpoint(TestSetup):
    """Notifications endpoint tests - Phase 3 Feature (Alerts Center)"""
    
    def test_get_notifications(self, headers):
        """Test notifications endpoint"""
        response = requests.get(f"{BASE_URL}/api/notifications", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Notifications endpoint returned {len(data)} notifications")
        if len(data) > 0:
            notif = data[0]
            assert "type" in notif
            assert "severity" in notif
            assert "title" in notif
            assert "message" in notif
            print(f"  - First notification: {notif['type']} - {notif['title']}")


class TestMonthlyReports(TestSetup):
    """Monthly reports endpoint tests - Phase 3 Feature (Smart Reports)"""
    
    def test_monthly_report_current_month(self, headers):
        """Test monthly report for current period"""
        from datetime import datetime
        now = datetime.now()
        response = requests.get(
            f"{BASE_URL}/api/reports/monthly?month={now.month}&year={now.year}",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "month" in data
        assert "year" in data
        assert "new_phonograms" in data
        assert "new_partners" in data
        assert "top_partners" in data
        assert "top_artists" in data
        print(f"✓ Monthly report for {now.month}/{now.year}:")
        print(f"  - New phonograms: {data['new_phonograms']}")
        print(f"  - New partners: {data['new_partners']}")
        print(f"  - Top partners count: {len(data.get('top_partners', []))}")
    
    def test_monthly_report_past_period(self, headers):
        """Test monthly report for past period"""
        response = requests.get(
            f"{BASE_URL}/api/reports/monthly?month=1&year=2025",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["month"] == 1
        assert data["year"] == 2025
        print("✓ Monthly report for past period (Jan 2025) works")
    
    def test_monthly_report_invalid_month(self, headers):
        """Test monthly report with invalid month"""
        response = requests.get(
            f"{BASE_URL}/api/reports/monthly?month=13&year=2024",
            headers=headers
        )
        # Should return 422 for validation error
        assert response.status_code == 422
        print("✓ Invalid month (13) properly rejected with 422")


class TestReportTemplatesCRUD(TestSetup):
    """Report Templates CRUD tests - Phase 3 Feature"""
    
    test_template_id = None
    
    def test_get_templates(self, headers):
        """Test listing report templates"""
        response = requests.get(f"{BASE_URL}/api/report-templates", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Report templates list returned {len(data)} templates")
        if len(data) > 0:
            template = data[0]
            assert "id" in template
            assert "name" in template
            print(f"  - Existing template: {template['name']}")
    
    def test_create_template(self, headers):
        """Test creating a new report template"""
        template_data = {
            "name": "TEST_Template_Phase3",
            "description": "Test template for Phase 3 testing",
            "type": "quarterly",
            "page_orientation": "P",
            "sections": [
                {"key": "header", "label": "Header", "enabled": True, "config": {"title": "Test Report"}},
                {"key": "summary", "label": "Summary", "enabled": True, "config": {}},
                {"key": "partner_table", "label": "Partners", "enabled": True, "config": {}},
                {"key": "footer", "label": "Footer", "enabled": True, "config": {"text": "Test Footer"}}
            ]
        }
        response = requests.post(f"{BASE_URL}/api/report-templates", headers=headers, json=template_data)
        assert response.status_code == 201
        data = response.json()
        assert "id" in data
        assert data["name"] == "TEST_Template_Phase3"
        TestReportTemplatesCRUD.test_template_id = data["id"]
        print(f"✓ Created template: {data['name']} (ID: {data['id'][:8]}...)")
    
    def test_get_single_template(self, headers):
        """Test getting a single template"""
        if not TestReportTemplatesCRUD.test_template_id:
            pytest.skip("No template created")
        
        template_id = TestReportTemplatesCRUD.test_template_id
        response = requests.get(f"{BASE_URL}/api/report-templates/{template_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == template_id
        print(f"✓ Retrieved single template: {data['name']}")
    
    def test_update_template(self, headers):
        """Test updating a report template"""
        if not TestReportTemplatesCRUD.test_template_id:
            pytest.skip("No template created")
        
        template_id = TestReportTemplatesCRUD.test_template_id
        update_data = {
            "description": "Updated description for Phase 3 testing"
        }
        response = requests.put(f"{BASE_URL}/api/report-templates/{template_id}", headers=headers, json=update_data)
        assert response.status_code == 200
        data = response.json()
        assert data["description"] == "Updated description for Phase 3 testing"
        print(f"✓ Updated template description")
    
    def test_delete_template(self, headers):
        """Test deleting a report template"""
        if not TestReportTemplatesCRUD.test_template_id:
            pytest.skip("No template created")
        
        template_id = TestReportTemplatesCRUD.test_template_id
        response = requests.delete(f"{BASE_URL}/api/report-templates/{template_id}", headers=headers)
        assert response.status_code == 200
        print(f"✓ Deleted test template")
        TestReportTemplatesCRUD.test_template_id = None


class TestPDFExport(TestSetup):
    """PDF Export endpoint tests - Phase 3 Feature"""
    
    def test_export_pdf_default(self, headers):
        """Test PDF export with default template"""
        response = requests.get(
            f"{BASE_URL}/api/reports/export-pdf?year=2026&quarter=1",
            headers=headers
        )
        assert response.status_code == 200
        # Check content type is PDF
        content_type = response.headers.get('content-type', '')
        assert 'application/pdf' in content_type, f"Expected PDF, got {content_type}"
        # Check we got some content
        assert len(response.content) > 100, "PDF content too small"
        print(f"✓ PDF export (default template) - {len(response.content)} bytes")
    
    def test_export_pdf_with_template(self, headers):
        """Test PDF export with custom template ID"""
        # First, get existing templates
        templates_res = requests.get(f"{BASE_URL}/api/report-templates", headers=headers)
        templates = templates_res.json()
        
        if len(templates) > 0:
            template_id = templates[0]["id"]
            response = requests.get(
                f"{BASE_URL}/api/reports/export-pdf?year=2026&quarter=1&template_id={template_id}",
                headers=headers
            )
            assert response.status_code == 200
            assert 'application/pdf' in response.headers.get('content-type', '')
            print(f"✓ PDF export with template {template_id[:8]}... - {len(response.content)} bytes")
        else:
            # Test with non-existent template should use default
            response = requests.get(
                f"{BASE_URL}/api/reports/export-pdf?year=2026&quarter=1&template_id=nonexistent",
                headers=headers
            )
            assert response.status_code == 200
            print("✓ PDF export with non-existent template uses default")


class TestPartnersEnhanced(TestSetup):
    """Partners endpoint tests with Phase 3 enhancements - filters"""
    
    def test_partners_list(self, headers):
        """Test partners list endpoint"""
        response = requests.get(f"{BASE_URL}/api/partners", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Partners list returned {len(data)} partners")
        if len(data) > 0:
            partner = data[0]
            # Check enhanced fields
            assert "person_type" in partner
            assert "phone" in partner
            assert "bank_details" in partner
            print(f"  - First partner: {partner['name']} ({partner.get('person_type', 'N/A')})")
    
    def test_partners_filter_by_status(self, headers):
        """Test partners filter by status"""
        response = requests.get(f"{BASE_URL}/api/partners?status=active", headers=headers)
        assert response.status_code == 200
        data = response.json()
        # All returned should be active
        for p in data:
            assert p.get("status") == "active", f"Partner {p['name']} is not active"
        print(f"✓ Partners filter by status=active: {len(data)} results")
    
    def test_partners_filter_by_person_type(self, headers):
        """Test partners filter by person_type"""
        response = requests.get(f"{BASE_URL}/api/partners?person_type=juridica", headers=headers)
        assert response.status_code == 200
        data = response.json()
        for p in data:
            assert p.get("person_type") == "juridica", f"Partner {p['name']} is not juridica"
        print(f"✓ Partners filter by person_type=juridica: {len(data)} results")


class TestCatalogsEnhanced(TestSetup):
    """Catalogs endpoint tests with Phase 3 enhancements - ISRC metrics"""
    
    def test_catalogs_with_isrc_metrics(self, headers):
        """Test catalogs have ISRC metrics"""
        response = requests.get(f"{BASE_URL}/api/catalogs", headers=headers)
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Catalogs list returned {len(data)} catalogs")
        if len(data) > 0:
            catalog = data[0]
            # Check ISRC metrics fields
            assert "phonograms_count" in catalog
            assert "phonograms_with_isrc" in catalog
            assert "phonograms_without_isrc" in catalog
            print(f"  - {catalog['name']}: {catalog['phonograms_with_isrc']} with ISRC, {catalog['phonograms_without_isrc']} without")


class TestPhonogramsISRCValidation(TestSetup):
    """Phonograms endpoint with ISRC duplicate blocking - Phase 3 Feature"""
    
    def test_phonograms_list(self, headers):
        """Test phonograms list"""
        response = requests.get(f"{BASE_URL}/api/phonograms", headers=headers)
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Phonograms list returned {len(data)} phonograms")
    
    def test_phonogram_create_duplicate_isrc_blocked(self, headers):
        """Test that creating phonogram with duplicate ISRC is blocked"""
        # First, get an existing phonogram with ISRC
        phonograms_res = requests.get(f"{BASE_URL}/api/phonograms", headers=headers)
        phonograms = phonograms_res.json()
        
        existing_isrc = None
        for p in phonograms:
            if p.get("isrc"):
                existing_isrc = p["isrc"]
                break
        
        if not existing_isrc:
            print("⚠ No existing ISRC found to test duplicate blocking")
            return
        
        # Also need a catalog and artist
        catalogs_res = requests.get(f"{BASE_URL}/api/catalogs", headers=headers)
        artists_res = requests.get(f"{BASE_URL}/api/artists", headers=headers)
        catalogs = catalogs_res.json()
        artists = artists_res.json()
        
        if not catalogs or not artists:
            print("⚠ No catalogs or artists found to create test phonogram")
            return
        
        # Try to create with duplicate ISRC
        duplicate_data = {
            "title": "TEST_Duplicate ISRC Test",
            "artist_id": artists[0]["id"],
            "artist_name": artists[0]["name"],
            "isrc": existing_isrc,
            "catalog_id": catalogs[0]["id"]
        }
        response = requests.post(f"{BASE_URL}/api/phonograms", headers=headers, json=duplicate_data)
        
        # Should be blocked with 400
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        detail = data.get("detail", {})
        if isinstance(detail, dict):
            assert detail.get("error") == "ISRC_DUPLICATE"
            print(f"✓ Duplicate ISRC {existing_isrc} properly blocked")
        else:
            print(f"✓ Duplicate ISRC blocked: {detail}")


class TestQuarterlyReport(TestSetup):
    """Quarterly report tests"""
    
    def test_quarterly_report(self, headers):
        """Test quarterly report generation"""
        response = requests.get(
            f"{BASE_URL}/api/reports/quarterly?year=2026&quarter=1",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Quarterly report Q1/2026: {len(data)} partner reports")
    
    def test_quarterly_export_csv(self, headers):
        """Test quarterly report CSV export"""
        response = requests.get(
            f"{BASE_URL}/api/reports/export?year=2026&quarter=1&format=csv",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "data" in data
        assert "filename" in data
        print(f"✓ CSV export: {data['filename']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
