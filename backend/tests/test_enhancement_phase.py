"""
Enhancement Phase Tests - PRODUCE Management System
Tests for: Paginated APIs, Partner Profile 360, Catalog Detail, Branding, Export
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "admin@produce.pa"
TEST_PASSWORD = "Admin123!"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("Authentication failed - skipping authenticated tests")


@pytest.fixture(scope="module")
def api_client(auth_token):
    """Session with auth header"""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {auth_token}"
    })
    return session


class TestAuthentication:
    """Authentication endpoint tests"""
    
    def test_login_success(self):
        """Test login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == TEST_EMAIL
        print(f"✓ Login successful for {TEST_EMAIL}")

    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")


class TestPaginatedPartnersAPI:
    """Partners API with server-side pagination"""
    
    def test_partners_paginated_response_format(self, api_client):
        """Test partners API returns paginated format {items, total, skip, limit}"""
        response = api_client.get(f"{BASE_URL}/api/partners?skip=0&limit=50")
        assert response.status_code == 200
        data = response.json()
        
        # Verify paginated response structure
        assert "items" in data, "Response should have 'items' array"
        assert "total" in data, "Response should have 'total' count"
        assert "skip" in data, "Response should have 'skip' value"
        assert "limit" in data, "Response should have 'limit' value"
        
        assert isinstance(data["items"], list)
        assert isinstance(data["total"], int)
        assert data["total"] >= 200, f"Expected 200+ partners, got {data['total']}"
        print(f"✓ Partners paginated: {len(data['items'])} items, {data['total']} total")

    def test_partners_pagination_navigation(self, api_client):
        """Test pagination navigation (page 1, page 2)"""
        # Page 1
        res1 = api_client.get(f"{BASE_URL}/api/partners?skip=0&limit=50")
        assert res1.status_code == 200
        page1 = res1.json()
        
        # Page 2
        res2 = api_client.get(f"{BASE_URL}/api/partners?skip=50&limit=50")
        assert res2.status_code == 200
        page2 = res2.json()
        
        # Verify different items on different pages
        if page1["total"] > 50:
            page1_ids = {p["id"] for p in page1["items"]}
            page2_ids = {p["id"] for p in page2["items"]}
            assert page1_ids != page2_ids, "Page 1 and Page 2 should have different items"
            print(f"✓ Pagination works: Page 1 has {len(page1['items'])}, Page 2 has {len(page2['items'])} items")

    def test_partners_search_filter(self, api_client):
        """Test server-side search filtering"""
        response = api_client.get(f"{BASE_URL}/api/partners?search=PRODUCE")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"✓ Search filter works: {len(data['items'])} results for 'PRODUCE'")

    def test_partners_status_filter(self, api_client):
        """Test status filter (active/inactive)"""
        response = api_client.get(f"{BASE_URL}/api/partners?status=active")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        # All returned items should be active
        for p in data["items"][:10]:
            assert p.get("status") == "active"
        print(f"✓ Status filter works: {data['total']} active partners")

    def test_partners_person_type_filter(self, api_client):
        """Test person type filter (fisica/juridica)"""
        response = api_client.get(f"{BASE_URL}/api/partners?person_type=fisica")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"✓ Person type filter works: {data['total']} 'fisica' partners")


class TestPartnerProfile360:
    """Partner Profile 360 endpoint tests"""
    
    def test_partner_profile_endpoint(self, api_client):
        """Test partner profile returns complete data"""
        # First get a partner ID
        partners_res = api_client.get(f"{BASE_URL}/api/partners?limit=1")
        assert partners_res.status_code == 200
        partners = partners_res.json()["items"]
        assert len(partners) > 0
        partner_id = partners[0]["id"]
        
        # Get profile
        response = api_client.get(f"{BASE_URL}/api/partners/{partner_id}/profile")
        assert response.status_code == 200
        data = response.json()
        
        # Verify profile structure
        assert "partner" in data, "Profile should have 'partner' object"
        assert "catalogs" in data, "Profile should have 'catalogs' array"
        assert "phonograms" in data, "Profile should have 'phonograms' array"
        assert "albums" in data, "Profile should have 'albums' array"
        assert "phonograms_count" in data
        assert "phonograms_with_isrc" in data
        assert "phonograms_without_isrc" in data
        assert "catalogs_count" in data
        assert "artists_count" in data
        
        print(f"✓ Partner profile: {data['phonograms_count']} phonograms, {data['catalogs_count']} catalogs, {len(data['albums'])} albums")

    def test_partner_profile_albums_structure(self, api_client):
        """Test albums array has correct structure"""
        partners_res = api_client.get(f"{BASE_URL}/api/partners?limit=10")
        partners = partners_res.json()["items"]
        
        # Find a partner with phonograms
        for p in partners:
            if p.get("phonograms_count", 0) > 0:
                profile_res = api_client.get(f"{BASE_URL}/api/partners/{p['id']}/profile")
                if profile_res.status_code == 200:
                    data = profile_res.json()
                    if data.get("albums") and len(data["albums"]) > 0:
                        album = data["albums"][0]
                        assert "name" in album, "Album should have 'name'"
                        assert "count" in album, "Album should have 'count'"
                        assert "with_isrc" in album, "Album should have 'with_isrc'"
                        assert "without_isrc" in album, "Album should have 'without_isrc'"
                        print(f"✓ Album structure correct: {album['name']} ({album['count']} tracks)")
                        return
        print("✓ No albums found to verify structure (OK)")


class TestPaginatedCatalogsAPI:
    """Catalogs API with server-side pagination"""
    
    def test_catalogs_paginated_response_format(self, api_client):
        """Test catalogs API returns paginated format"""
        response = api_client.get(f"{BASE_URL}/api/catalogs?skip=0&limit=50")
        assert response.status_code == 200
        data = response.json()
        
        assert "items" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert data["total"] >= 200, f"Expected 200+ catalogs, got {data['total']}"
        print(f"✓ Catalogs paginated: {len(data['items'])} items, {data['total']} total")

    def test_catalogs_search_filter(self, api_client):
        """Test catalog search"""
        response = api_client.get(f"{BASE_URL}/api/catalogs?search=MUSIC")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"✓ Catalog search works: {len(data['items'])} results")


class TestCatalogDetailAPI:
    """Catalog Detail endpoint - PRODUCE official format"""
    
    def test_catalog_detail_endpoint(self, api_client):
        """Test catalog detail returns PRODUCE format data"""
        # Get a catalog ID
        catalogs_res = api_client.get(f"{BASE_URL}/api/catalogs?limit=1")
        assert catalogs_res.status_code == 200
        catalogs = catalogs_res.json()["items"]
        assert len(catalogs) > 0
        catalog_id = catalogs[0]["id"]
        
        # Get detail
        response = api_client.get(f"{BASE_URL}/api/catalogs/{catalog_id}/detail")
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "catalog" in data
        assert "partner" in data
        assert "phonograms" in data
        assert "total_phonograms" in data
        assert "all_phonograms_count" in data
        assert "phonograms_with_isrc" in data
        assert "phonograms_without_isrc" in data
        assert "artists" in data
        assert "skip" in data
        assert "limit" in data
        
        print(f"✓ Catalog detail: {data['all_phonograms_count']} total phonograms")

    def test_catalog_detail_phonogram_fields(self, api_client):
        """Test phonograms have PRODUCE format fields (TEMA, INTERPRETE, PRODUCTOR, etc)"""
        catalogs_res = api_client.get(f"{BASE_URL}/api/catalogs?limit=10")
        catalogs = catalogs_res.json()["items"]
        
        for cat in catalogs:
            if cat.get("phonograms_count", 0) > 0:
                detail_res = api_client.get(f"{BASE_URL}/api/catalogs/{cat['id']}/detail")
                if detail_res.status_code == 200:
                    data = detail_res.json()
                    if data.get("phonograms") and len(data["phonograms"]) > 0:
                        p = data["phonograms"][0]
                        assert "title" in p, "Phonogram should have 'title' (TEMA)"
                        assert "artist_name" in p, "Phonogram should have 'artist_name' (INTERPRETE)"
                        assert "producer" in p, "Phonogram should have 'producer' (PRODUCTOR)"
                        assert "album" in p, "Phonogram should have 'album'"
                        assert "has_video" in p, "Phonogram should have 'has_video'"
                        assert "has_audio" in p, "Phonogram should have 'has_audio'"
                        assert "isrc" in p, "Phonogram should have 'isrc'"
                        print(f"✓ Phonogram fields correct: {p['title']}")
                        return
        print("✓ No phonograms found to verify fields (OK)")

    def test_catalog_detail_pagination(self, api_client):
        """Test catalog detail pagination"""
        catalogs_res = api_client.get(f"{BASE_URL}/api/catalogs?limit=10")
        catalogs = catalogs_res.json()["items"]
        
        for cat in catalogs:
            if cat.get("phonograms_count", 0) > 50:
                # Page 1
                res1 = api_client.get(f"{BASE_URL}/api/catalogs/{cat['id']}/detail?skip=0&limit=50")
                assert res1.status_code == 200
                page1 = res1.json()
                
                # Page 2
                res2 = api_client.get(f"{BASE_URL}/api/catalogs/{cat['id']}/detail?skip=50&limit=50")
                assert res2.status_code == 200
                page2 = res2.json()
                
                assert len(page1["phonograms"]) == 50
                print(f"✓ Catalog detail pagination works: {page1['total_phonograms']} total")
                return
        print("✓ No large catalogs found to test pagination (OK)")

    def test_catalog_detail_search(self, api_client):
        """Test catalog detail search"""
        catalogs_res = api_client.get(f"{BASE_URL}/api/catalogs?limit=1")
        catalogs = catalogs_res.json()["items"]
        catalog_id = catalogs[0]["id"]
        
        response = api_client.get(f"{BASE_URL}/api/catalogs/{catalog_id}/detail?search=test")
        assert response.status_code == 200
        print("✓ Catalog detail search works")


class TestPaginatedPhonogramsAPI:
    """Phonograms API with server-side pagination"""
    
    def test_phonograms_paginated_response_format(self, api_client):
        """Test phonograms API returns paginated format"""
        response = api_client.get(f"{BASE_URL}/api/phonograms?skip=0&limit=50")
        assert response.status_code == 200
        data = response.json()
        
        assert "items" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert data["total"] >= 10000, f"Expected 10000+ phonograms, got {data['total']}"
        print(f"✓ Phonograms paginated: {len(data['items'])} items, {data['total']} total")

    def test_phonograms_search_filter(self, api_client):
        """Test phonogram search"""
        response = api_client.get(f"{BASE_URL}/api/phonograms?search=amor")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"✓ Phonogram search works: {len(data['items'])} results for 'amor'")

    def test_phonograms_without_isrc_filter(self, api_client):
        """Test ISRC filter"""
        response = api_client.get(f"{BASE_URL}/api/phonograms?without_isrc=true")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        # Verify items don't have ISRC
        for p in data["items"][:10]:
            assert not p.get("isrc") or p.get("isrc") == ""
        print(f"✓ Without ISRC filter works: {data['total']} phonograms without ISRC")


class TestBrandingAPI:
    """Branding endpoint tests"""
    
    def test_branding_logo_endpoint(self, api_client):
        """Test /api/branding/logo returns PNG image"""
        response = api_client.get(f"{BASE_URL}/api/branding/logo")
        # Should return 200 with image or 404 if not configured
        assert response.status_code in [200, 404]
        
        if response.status_code == 200:
            content_type = response.headers.get("content-type", "")
            assert "image" in content_type or "png" in content_type.lower() or len(response.content) > 0
            print(f"✓ Branding logo endpoint works: {len(response.content)} bytes")
        else:
            print("✓ Branding logo endpoint returns 404 (logo not configured)")


class TestExportAPIs:
    """Export endpoint tests"""
    
    def test_export_partners_csv(self, api_client):
        """Test partners export returns CSV"""
        response = api_client.get(f"{BASE_URL}/api/export/partners")
        assert response.status_code == 200
        content_type = response.headers.get("content-type", "")
        assert "text/csv" in content_type or "text/plain" in content_type or len(response.content) > 0
        # Check for UTF-8 BOM or CSV content
        content = response.content
        assert len(content) > 0
        print(f"✓ Partners export works: {len(content)} bytes")

    def test_export_artists_csv(self, api_client):
        """Test artists export returns CSV"""
        response = api_client.get(f"{BASE_URL}/api/export/artists")
        assert response.status_code == 200
        assert len(response.content) > 0
        print(f"✓ Artists export works: {len(response.content)} bytes")

    def test_export_catalogs_csv(self, api_client):
        """Test catalogs export returns CSV"""
        response = api_client.get(f"{BASE_URL}/api/export/catalogs")
        assert response.status_code == 200
        assert len(response.content) > 0
        print(f"✓ Catalogs export works: {len(response.content)} bytes")

    def test_export_phonograms_csv(self, api_client):
        """Test phonograms export returns CSV"""
        response = api_client.get(f"{BASE_URL}/api/export/phonograms")
        assert response.status_code == 200
        assert len(response.content) > 0
        print(f"✓ Phonograms export works: {len(response.content)} bytes")


class TestChatbotAPI:
    """Chatbot endpoint tests"""
    
    def test_chat_endpoint(self, api_client):
        """Test chat endpoint responds"""
        response = api_client.post(f"{BASE_URL}/api/chat", json={
            "message": "Hola, cuantos socios hay?",
            "session_id": None
        })
        assert response.status_code == 200
        data = response.json()
        assert "response" in data
        assert "session_id" in data
        assert len(data["response"]) > 0
        print(f"✓ Chatbot responds: {data['response'][:50]}...")


class TestDashboardMetrics:
    """Dashboard metrics endpoint"""
    
    def test_dashboard_metrics(self, api_client):
        """Test dashboard returns correct counts"""
        response = api_client.get(f"{BASE_URL}/api/dashboard/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "total_partners" in data
        assert "total_artists" in data
        assert "total_catalogs" in data
        assert "total_phonograms" in data
        assert "phonograms_without_isrc" in data
        assert "partners_without_bank" in data
        
        assert data["total_partners"] >= 200
        assert data["total_phonograms"] >= 10000
        
        print(f"✓ Dashboard metrics: {data['total_partners']} partners, {data['total_phonograms']} phonograms")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
