"""
Phase 4 Backend Tests for PRODUCE Management System

Tests cover:
- Dashboard metrics with real data (211 partners, 2362 artists, 208 catalogs, 13227 phonograms)
- Export endpoints (partners, artists, phonograms, catalogs)
- Import endpoints (socios, temas, general)
- Chatbot functionality
- Partners page with filters
- Phonograms with ISRC validation
- Catalogs metrics
- Smart Reports
- Alerts Center
- Report Templates
"""

import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL')
if BASE_URL:
    BASE_URL = BASE_URL.rstrip('/')

TEST_EMAIL = "admin@produce.pa"
TEST_PASSWORD = "Admin123!"

@pytest.fixture(scope="module")
def auth_token():
    """Authenticate and get token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip(f"Authentication failed: {response.status_code} - {response.text}")

@pytest.fixture
def auth_headers(auth_token):
    """Headers with auth token"""
    return {"Authorization": f"Bearer {auth_token}"}


class TestDashboardMetrics:
    """Dashboard metrics tests - Verify real data counts"""
    
    def test_dashboard_returns_metrics(self, auth_headers):
        """Dashboard endpoint returns metrics"""
        response = requests.get(f"{BASE_URL}/api/dashboard/metrics", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify metrics structure
        assert "total_partners" in data
        assert "total_artists" in data
        assert "total_catalogs" in data
        assert "total_phonograms" in data
        assert "phonograms_with_isrc" in data
        assert "phonograms_without_isrc" in data
        print(f"Dashboard metrics: {data}")
    
    def test_dashboard_has_real_data(self, auth_headers):
        """Dashboard shows significant data counts (from imported data)"""
        response = requests.get(f"{BASE_URL}/api/dashboard/metrics", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # According to requirements: 211 partners, 2362 artists, 208 catalogs, 13227 phonograms
        # Allow some tolerance for test data
        assert data["total_partners"] >= 200, f"Expected >= 200 partners, got {data['total_partners']}"
        assert data["total_artists"] >= 2000, f"Expected >= 2000 artists, got {data['total_artists']}"
        assert data["total_catalogs"] >= 200, f"Expected >= 200 catalogs, got {data['total_catalogs']}"
        assert data["total_phonograms"] >= 13000, f"Expected >= 13000 phonograms, got {data['total_phonograms']}"
        print(f"Real data counts verified: {data['total_partners']} partners, {data['total_artists']} artists, {data['total_catalogs']} catalogs, {data['total_phonograms']} phonograms")


class TestPartnersWithFilters:
    """Partners endpoint tests with filtering"""
    
    def test_partners_list_loads(self, auth_headers):
        """Partners list returns data"""
        response = requests.get(f"{BASE_URL}/api/partners", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        print(f"Partners list returned {len(data)} items (default limit)")
    
    def test_partners_filter_by_status_active(self, auth_headers):
        """Filter partners by status=active"""
        response = requests.get(f"{BASE_URL}/api/partners?status=active", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        for partner in data[:10]:  # Check first 10
            assert partner.get("status") == "active", f"Partner {partner['name']} has status {partner.get('status')}"
        print(f"Active partners filter returned {len(data)} items")
    
    def test_partners_filter_by_person_type(self, auth_headers):
        """Filter partners by person_type"""
        response = requests.get(f"{BASE_URL}/api/partners?person_type=juridica", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        for partner in data[:10]:  # Check first 10
            assert partner.get("person_type") == "juridica", f"Partner {partner['name']} has person_type {partner.get('person_type')}"
        print(f"Juridica filter returned {len(data)} items")
    
    def test_partners_search(self, auth_headers):
        """Partners search functionality"""
        response = requests.get(f"{BASE_URL}/api/partners?search=PRODUCE", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        print(f"Search 'PRODUCE' returned {len(data)} partners")
    
    def test_partners_pagination(self, auth_headers):
        """Partners pagination works"""
        # Get first page
        resp1 = requests.get(f"{BASE_URL}/api/partners?skip=0&limit=10", headers=auth_headers)
        assert resp1.status_code == 200
        page1 = resp1.json()
        
        # Get second page
        resp2 = requests.get(f"{BASE_URL}/api/partners?skip=10&limit=10", headers=auth_headers)
        assert resp2.status_code == 200
        page2 = resp2.json()
        
        # Pages should be different (assuming enough data)
        if len(page1) >= 10 and len(page2) >= 1:
            assert page1[0]["id"] != page2[0]["id"], "Pagination returned same data"
        print(f"Pagination: page1={len(page1)} items, page2={len(page2)} items")


class TestPhonogramsWithISRC:
    """Phonograms endpoint tests with ISRC validation"""
    
    def test_phonograms_list_loads(self, auth_headers):
        """Phonograms list returns data"""
        response = requests.get(f"{BASE_URL}/api/phonograms?limit=50", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Phonograms list returned {len(data)} items")
    
    def test_phonograms_without_isrc_filter(self, auth_headers):
        """Filter phonograms without ISRC"""
        response = requests.get(f"{BASE_URL}/api/phonograms?without_isrc=true&limit=20", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        for p in data[:10]:
            assert not p.get("isrc") or p.get("isrc") == "", f"Phonogram {p['title']} has ISRC: {p.get('isrc')}"
        print(f"Phonograms without ISRC: {len(data)} items")
    
    def test_isrc_validation_endpoint(self, auth_headers):
        """ISRC validation endpoint works"""
        # Test with a valid ISRC format
        response = requests.get(f"{BASE_URL}/api/isrc/validate/USTEST1234567", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "is_duplicate" in data
        assert "message" in data
        print(f"ISRC validation response: {data}")


class TestCatalogsMetrics:
    """Catalogs endpoint tests with metrics"""
    
    def test_catalogs_list_loads(self, auth_headers):
        """Catalogs list returns data with metrics"""
        response = requests.get(f"{BASE_URL}/api/catalogs", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Check catalog structure includes metrics
        first_catalog = data[0]
        assert "phonograms_count" in first_catalog
        assert "phonograms_with_isrc" in first_catalog
        assert "phonograms_without_isrc" in first_catalog
        print(f"Catalogs list returned {len(data)} items with metrics")


class TestExportEndpoints:
    """Export CSV endpoints tests"""
    
    def test_export_partners_csv(self, auth_headers):
        """Export partners as CSV"""
        response = requests.get(f"{BASE_URL}/api/export/partners", headers=auth_headers)
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("Content-Type", "")
        
        content = response.content.decode('utf-8-sig')
        lines = content.strip().split('\n')
        assert len(lines) > 1, "CSV should have header and data"
        
        # Check header
        header = lines[0]
        assert "Nombre" in header
        assert "RUC" in header
        print(f"Export partners CSV: {len(lines)} rows")
    
    def test_export_artists_csv(self, auth_headers):
        """Export artists as CSV"""
        response = requests.get(f"{BASE_URL}/api/export/artists", headers=auth_headers)
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("Content-Type", "")
        
        content = response.content.decode('utf-8-sig')
        lines = content.strip().split('\n')
        assert len(lines) > 1
        print(f"Export artists CSV: {len(lines)} rows")
    
    def test_export_phonograms_csv(self, auth_headers):
        """Export phonograms as CSV"""
        response = requests.get(f"{BASE_URL}/api/export/phonograms", headers=auth_headers)
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("Content-Type", "")
        
        content = response.content.decode('utf-8-sig')
        lines = content.strip().split('\n')
        assert len(lines) > 1
        print(f"Export phonograms CSV: {len(lines)} rows")
    
    def test_export_catalogs_csv(self, auth_headers):
        """Export catalogs as CSV"""
        response = requests.get(f"{BASE_URL}/api/export/catalogs", headers=auth_headers)
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("Content-Type", "")
        
        content = response.content.decode('utf-8-sig')
        lines = content.strip().split('\n')
        assert len(lines) > 1
        print(f"Export catalogs CSV: {len(lines)} rows")
    
    def test_export_invalid_entity(self, auth_headers):
        """Export invalid entity returns 400"""
        response = requests.get(f"{BASE_URL}/api/export/invalid_entity", headers=auth_headers)
        assert response.status_code == 400


class TestImportEndpoints:
    """Import endpoints tests (socios, temas, general)"""
    
    def test_import_template_download(self, auth_headers):
        """Import template endpoint returns CSV template"""
        response = requests.get(f"{BASE_URL}/api/import/template", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "template" in data
        assert "filename" in data
        print(f"Import template: {data['filename']}")
    
    def test_import_socios_endpoint_exists(self, auth_headers):
        """Import socios endpoint is accessible"""
        # Create a minimal CSV content for testing
        csv_content = "SOCIOS,CATALOGOS\nTest Partner,Test Catalog"
        files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
        
        # Note: We're just testing the endpoint exists and accepts files
        # We don't want to actually import test data
        response = requests.post(
            f"{BASE_URL}/api/import/socios",
            headers={"Authorization": auth_headers["Authorization"]},
            files=files
        )
        assert response.status_code in [200, 400], f"Unexpected status: {response.status_code}"
        print(f"Import socios endpoint: status {response.status_code}")
    
    def test_import_temas_endpoint_exists(self, auth_headers):
        """Import temas endpoint is accessible"""
        # This endpoint expects Excel format, so we test with empty request
        response = requests.post(
            f"{BASE_URL}/api/import/temas",
            headers={"Authorization": auth_headers["Authorization"]}
        )
        # Should return 422 (missing file) not 404 or 500
        assert response.status_code in [200, 400, 422], f"Unexpected status: {response.status_code}"
        print(f"Import temas endpoint: status {response.status_code}")


class TestChatbot:
    """Chatbot endpoint tests"""
    
    def test_chat_endpoint_responds(self, auth_headers):
        """Chatbot endpoint accepts messages and responds"""
        response = requests.post(
            f"{BASE_URL}/api/chat",
            headers=auth_headers,
            json={"message": "Hola, cuantos socios hay?"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "response" in data
        assert "session_id" in data
        assert len(data["response"]) > 0
        print(f"Chatbot response: {data['response'][:100]}...")
    
    def test_chat_session_persistence(self, auth_headers):
        """Chatbot maintains session context"""
        # First message
        resp1 = requests.post(
            f"{BASE_URL}/api/chat",
            headers=auth_headers,
            json={"message": "Cuantos fonogramas hay?"}
        )
        assert resp1.status_code == 200
        session_id = resp1.json()["session_id"]
        
        # Second message with same session
        resp2 = requests.post(
            f"{BASE_URL}/api/chat",
            headers=auth_headers,
            json={"message": "Y cuantos tienen ISRC?", "session_id": session_id}
        )
        assert resp2.status_code == 200
        assert resp2.json()["session_id"] == session_id
        print(f"Chat session maintained: {session_id}")


class TestSmartReports:
    """Smart Reports endpoint tests"""
    
    def test_monthly_report_generation(self, auth_headers):
        """Generate monthly report"""
        response = requests.get(
            f"{BASE_URL}/api/reports/monthly?month=1&year=2026",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "month" in data
        assert "year" in data
        assert "new_phonograms" in data
        assert "top_partners" in data
        assert "top_artists" in data
        print(f"Monthly report: {data['new_phonograms']} new phonograms, {len(data['top_partners'])} top partners")


class TestAlertsCenter:
    """Alerts/Notifications endpoint tests"""
    
    def test_notifications_load(self, auth_headers):
        """Notifications endpoint returns alerts"""
        response = requests.get(f"{BASE_URL}/api/notifications", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        # Check notification structure if any exist
        if len(data) > 0:
            notif = data[0]
            assert "type" in notif
            assert "title" in notif
            assert "message" in notif
            assert "severity" in notif
        print(f"Notifications: {len(data)} alerts")
    
    def test_conflicts_detection(self, auth_headers):
        """Conflicts endpoint detects ISRC duplicates"""
        response = requests.get(f"{BASE_URL}/api/conflicts", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Conflicts detected: {len(data)}")


class TestReportTemplates:
    """Report Templates CRUD tests"""
    
    def test_templates_list(self, auth_headers):
        """List report templates"""
        response = requests.get(f"{BASE_URL}/api/report-templates", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Report templates: {len(data)} templates")
    
    def test_quarterly_report_generation(self, auth_headers):
        """Generate quarterly report"""
        response = requests.get(
            f"{BASE_URL}/api/reports/quarterly?year=2026&quarter=1",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Quarterly report: {len(data)} partner entries")


class TestArtistProfile:
    """Artist profile endpoint tests"""
    
    def test_artists_list(self, auth_headers):
        """Get artists list"""
        response = requests.get(f"{BASE_URL}/api/artists?limit=10", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        print(f"Artists: {len(data)} returned")
    
    def test_artist_profile_endpoint(self, auth_headers):
        """Artist profile returns detailed data"""
        # First get an artist
        artists_resp = requests.get(f"{BASE_URL}/api/artists?limit=1", headers=auth_headers)
        assert artists_resp.status_code == 200
        artists = artists_resp.json()
        
        if len(artists) > 0:
            artist_id = artists[0]["id"]
            profile_resp = requests.get(f"{BASE_URL}/api/artists/{artist_id}/profile", headers=auth_headers)
            assert profile_resp.status_code == 200
            profile = profile_resp.json()
            
            assert "artist" in profile
            assert "phonograms" in profile
            assert "phonograms_count" in profile
            assert "partners" in profile
            print(f"Artist profile: {profile['artist']['name']} with {profile['phonograms_count']} phonograms")


class TestUploadEndpoint:
    """File upload endpoint tests"""
    
    def test_upload_endpoint_exists(self, auth_headers):
        """Upload endpoint is accessible"""
        # Test with a small test file
        test_content = b"test content"
        files = {"file": ("test.txt", test_content, "text/plain")}
        
        response = requests.post(
            f"{BASE_URL}/api/upload",
            headers={"Authorization": auth_headers["Authorization"]},
            files=files
        )
        assert response.status_code == 200
        data = response.json()
        assert "storage_path" in data
        print(f"Upload successful: {data.get('storage_path', 'N/A')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
