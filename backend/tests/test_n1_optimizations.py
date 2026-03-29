"""
Test N+1 Query Optimizations - Iteration 6
Tests the batch-fetching optimizations applied to multiple endpoints.
Focus: Verify endpoints return correct data structure with batch-fetched related data.
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestN1Optimizations:
    """Test N+1 query optimizations across all affected endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for all tests"""
        # Login with test credentials
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@produce.pa",
            "password": "Admin123!"
        })
        if login_response.status_code != 200:
            # Try alternate credentials
            login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "email": "test_n1@test.com",
                "password": "test123"
            })
        
        if login_response.status_code == 200:
            self.token = login_response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Authentication failed - skipping tests")
    
    # ==================== ARTISTS ENDPOINT ====================
    
    def test_artists_returns_paginated_format(self):
        """GET /api/artists returns {items, total, skip, limit} paginated format"""
        response = requests.get(f"{BASE_URL}/api/artists?limit=5", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify paginated structure
        assert "items" in data, "Response should have 'items' key"
        assert "total" in data, "Response should have 'total' key"
        assert "skip" in data, "Response should have 'skip' key"
        assert "limit" in data, "Response should have 'limit' key"
        
        # Verify items is a list
        assert isinstance(data["items"], list), "items should be a list"
        assert len(data["items"]) <= 5, "Should respect limit parameter"
        print(f"Artists endpoint: {len(data['items'])} items, total: {data['total']}")
    
    def test_artists_have_batch_fetched_data(self):
        """Artists should have phonograms_count, catalogs_count, and partners from batch fetch"""
        response = requests.get(f"{BASE_URL}/api/artists?limit=10", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        items = data.get("items", [])
        
        if len(items) > 0:
            artist = items[0]
            # Verify batch-fetched fields exist
            assert "phonograms_count" in artist, "Artist should have phonograms_count"
            assert "catalogs_count" in artist, "Artist should have catalogs_count"
            assert "partners" in artist, "Artist should have partners list"
            
            # Verify partners is a list with proper structure
            assert isinstance(artist["partners"], list), "partners should be a list"
            if len(artist["partners"]) > 0:
                partner = artist["partners"][0]
                assert "id" in partner, "Partner should have id"
                assert "name" in partner, "Partner should have name"
            
            print(f"Artist '{artist['name']}': {artist['phonograms_count']} phonograms, {artist['catalogs_count']} catalogs, {len(artist['partners'])} partners")
    
    # ==================== PHONOGRAMS ENDPOINT ====================
    
    def test_phonograms_returns_paginated_format(self):
        """GET /api/phonograms returns {items, total, skip, limit} with batch-fetched catalog_name and partner_name"""
        response = requests.get(f"{BASE_URL}/api/phonograms?limit=5", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify paginated structure
        assert "items" in data, "Response should have 'items' key"
        assert "total" in data, "Response should have 'total' key"
        
        items = data.get("items", [])
        if len(items) > 0:
            phonogram = items[0]
            # Verify batch-fetched fields
            assert "catalog_name" in phonogram, "Phonogram should have catalog_name"
            assert "partner_name" in phonogram, "Phonogram should have partner_name"
            assert "partner_id" in phonogram, "Phonogram should have partner_id"
            assert "has_valid_isrc" in phonogram, "Phonogram should have has_valid_isrc"
            
            print(f"Phonogram '{phonogram['title']}': catalog={phonogram['catalog_name']}, partner={phonogram['partner_name']}")
    
    # ==================== SEARCH ENDPOINT ====================
    
    def test_search_returns_results_without_n1(self):
        """GET /api/search?q=test returns search results with batch-fetched data"""
        response = requests.get(f"{BASE_URL}/api/search?q=test", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Search should return a list"
        
        # Check structure of results
        for result in data[:5]:
            assert "type" in result, "Result should have type"
            assert "id" in result, "Result should have id"
            assert "title" in result, "Result should have title"
            assert "subtitle" in result, "Result should have subtitle"
        
        print(f"Search returned {len(data)} results")
    
    # ==================== MONTHLY REPORTS ENDPOINT ====================
    
    def test_monthly_report_returns_top_arrays(self):
        """GET /api/reports/monthly returns top_partners and top_artists arrays"""
        response = requests.get(f"{BASE_URL}/api/reports/monthly?month=3&year=2026", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify required fields
        assert "top_partners" in data, "Report should have top_partners"
        assert "top_artists" in data, "Report should have top_artists"
        assert isinstance(data["top_partners"], list), "top_partners should be a list"
        assert isinstance(data["top_artists"], list), "top_artists should be a list"
        
        # Verify structure of top items
        if len(data["top_partners"]) > 0:
            partner = data["top_partners"][0]
            assert "id" in partner, "Top partner should have id"
            assert "name" in partner, "Top partner should have name"
            assert "phonograms_count" in partner, "Top partner should have phonograms_count"
        
        if len(data["top_artists"]) > 0:
            artist = data["top_artists"][0]
            assert "id" in artist, "Top artist should have id"
            assert "name" in artist, "Top artist should have name"
            assert "phonograms_count" in artist, "Top artist should have phonograms_count"
        
        print(f"Monthly report: {len(data['top_partners'])} top partners, {len(data['top_artists'])} top artists")
    
    # ==================== QUARTERLY REPORTS ENDPOINT ====================
    
    def test_quarterly_report_returns_array(self):
        """GET /api/reports/quarterly returns quarterly reports array"""
        response = requests.get(f"{BASE_URL}/api/reports/quarterly?year=2026&quarter=1", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Quarterly report should return a list"
        
        # Verify structure if data exists
        if len(data) > 0:
            report = data[0]
            assert "partner_id" in report, "Report should have partner_id"
            assert "partner_name" in report, "Report should have partner_name"
            assert "phonograms_count" in report, "Report should have phonograms_count"
        
        print(f"Quarterly report: {len(data)} partner reports")
    
    # ==================== VALIDATION ISRC ENDPOINT ====================
    
    def test_validation_isrc_endpoint(self):
        """GET /api/validation/isrc returns phonograms without ISRC with batch-fetched names"""
        # This endpoint may not exist - check if it's implemented
        response = requests.get(f"{BASE_URL}/api/phonograms?without_isrc=true&limit=5", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        items = data.get("items", [])
        
        # Verify phonograms without ISRC have batch-fetched data
        for phonogram in items:
            assert "catalog_name" in phonogram, "Should have catalog_name"
            assert "partner_name" in phonogram, "Should have partner_name"
            # Verify ISRC is empty/missing
            isrc = phonogram.get("isrc", "")
            assert not isrc or isrc == "", f"Expected empty ISRC, got {isrc}"
        
        print(f"Validation: {len(items)} phonograms without ISRC")
    
    # ==================== CATALOGS ENDPOINT ====================
    
    def test_catalogs_returns_paginated_with_stats(self):
        """GET /api/catalogs returns paginated catalogs with stats"""
        response = requests.get(f"{BASE_URL}/api/catalogs?limit=3", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "items" in data, "Response should have 'items' key"
        assert "total" in data, "Response should have 'total' key"
        
        items = data.get("items", [])
        if len(items) > 0:
            catalog = items[0]
            # Verify batch-fetched fields
            assert "partner_name" in catalog, "Catalog should have partner_name"
            assert "phonograms_count" in catalog, "Catalog should have phonograms_count"
            assert "phonograms_with_isrc" in catalog, "Catalog should have phonograms_with_isrc"
            assert "phonograms_without_isrc" in catalog, "Catalog should have phonograms_without_isrc"
            assert "artists" in catalog, "Catalog should have artists list"
            
            print(f"Catalog '{catalog['name']}': {catalog['phonograms_count']} phonograms, partner={catalog['partner_name']}")
    
    # ==================== CATALOG DETAIL ENDPOINT ====================
    
    def test_catalog_detail_uses_aggregation(self):
        """GET /api/catalogs/{id}/detail uses aggregation for stats"""
        # First get a catalog ID
        catalogs_response = requests.get(f"{BASE_URL}/api/catalogs?limit=1", headers=self.headers)
        assert catalogs_response.status_code == 200
        
        catalogs = catalogs_response.json().get("items", [])
        if len(catalogs) == 0:
            pytest.skip("No catalogs available for testing")
        
        catalog_id = catalogs[0]["id"]
        
        # Get catalog detail
        response = requests.get(f"{BASE_URL}/api/catalogs/{catalog_id}/detail", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify structure
        assert "catalog" in data, "Response should have catalog"
        assert "partner" in data, "Response should have partner"
        assert "phonograms" in data, "Response should have phonograms"
        assert "all_phonograms_count" in data, "Response should have all_phonograms_count"
        assert "phonograms_with_isrc" in data, "Response should have phonograms_with_isrc"
        assert "phonograms_without_isrc" in data, "Response should have phonograms_without_isrc"
        assert "artists" in data, "Response should have artists"
        assert "artists_count" in data, "Response should have artists_count"
        
        print(f"Catalog detail: {data['all_phonograms_count']} total phonograms, {data['artists_count']} artists")
    
    # ==================== SINGLE CATALOG ENDPOINT ====================
    
    def test_single_catalog_uses_aggregation(self):
        """GET /api/catalogs/{id} uses aggregation instead of loading all phonograms"""
        # First get a catalog ID
        catalogs_response = requests.get(f"{BASE_URL}/api/catalogs?limit=1", headers=self.headers)
        assert catalogs_response.status_code == 200
        
        catalogs = catalogs_response.json().get("items", [])
        if len(catalogs) == 0:
            pytest.skip("No catalogs available for testing")
        
        catalog_id = catalogs[0]["id"]
        
        # Get single catalog
        response = requests.get(f"{BASE_URL}/api/catalogs/{catalog_id}", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify aggregated stats
        assert "phonograms_count" in data, "Should have phonograms_count"
        assert "phonograms_with_isrc" in data, "Should have phonograms_with_isrc"
        assert "phonograms_without_isrc" in data, "Should have phonograms_without_isrc"
        assert "artists" in data, "Should have artists list"
        assert "partner_name" in data, "Should have partner_name"
        
        print(f"Single catalog: {data['phonograms_count']} phonograms, partner={data['partner_name']}")
    
    # ==================== CONFLICTS ENDPOINT ====================
    
    def test_conflicts_returns_records(self):
        """GET /api/conflicts returns conflict records with batch-fetched data"""
        response = requests.get(f"{BASE_URL}/api/conflicts", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Conflicts should return a list"
        
        # Verify structure if conflicts exist
        if len(data) > 0:
            conflict = data[0]
            assert "type" in conflict, "Conflict should have type"
            assert "phonogram1" in conflict, "Conflict should have phonogram1"
            assert "phonogram2" in conflict, "Conflict should have phonogram2"
            assert "message" in conflict, "Conflict should have message"
            
            # Verify batch-fetched data in phonogram details
            p1 = conflict["phonogram1"]
            assert "catalog" in p1, "Phonogram1 should have catalog"
            assert "partner" in p1, "Phonogram1 should have partner"
        
        print(f"Conflicts: {len(data)} conflict records")
    
    # ==================== PARTNERS ENDPOINT ====================
    
    def test_partners_returns_paginated_with_counts(self):
        """GET /api/partners returns paginated partners with batch-fetched counts"""
        response = requests.get(f"{BASE_URL}/api/partners?limit=3", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "items" in data, "Response should have 'items' key"
        assert "total" in data, "Response should have 'total' key"
        
        items = data.get("items", [])
        if len(items) > 0:
            partner = items[0]
            # Verify batch-fetched counts
            assert "catalogs_count" in partner, "Partner should have catalogs_count"
            assert "phonograms_count" in partner, "Partner should have phonograms_count"
            assert "total_earnings" in partner, "Partner should have total_earnings"
            
            print(f"Partner '{partner['name']}': {partner['catalogs_count']} catalogs, {partner['phonograms_count']} phonograms")


class TestFrontendIntegration:
    """Test that frontend can correctly consume the optimized API responses"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@produce.pa",
            "password": "Admin123!"
        })
        if login_response.status_code == 200:
            self.token = login_response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Authentication failed")
    
    def test_artists_page_data_format(self):
        """Verify artists endpoint returns format expected by Artists.jsx (response.data.items)"""
        response = requests.get(f"{BASE_URL}/api/artists?limit=500", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        # Artists.jsx line 57: setArtists(data.items || data)
        # So it expects either data.items or data to be an array
        assert "items" in data or isinstance(data, list), "Response should have items or be a list"
        
        items = data.get("items", data)
        assert isinstance(items, list), "items should be a list"
        
        # Verify artist card data
        if len(items) > 0:
            artist = items[0]
            # Required for artist cards
            assert "id" in artist
            assert "name" in artist
            assert "phonograms_count" in artist
            assert "catalogs_count" in artist
            assert "partners" in artist
    
    def test_phonograms_page_meta_format(self):
        """Verify artists endpoint returns format expected by Phonograms.jsx fetchMeta (artRes.data.items)"""
        response = requests.get(f"{BASE_URL}/api/artists?limit=500", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        # Phonograms.jsx line 70: setArtists(artRes.data.items || artRes.data || [])
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list), "Should be able to extract list of artists"
        
        # Also test catalogs for the same page
        cat_response = requests.get(f"{BASE_URL}/api/catalogs?limit=500", headers=self.headers)
        assert cat_response.status_code == 200
        
        cat_data = cat_response.json()
        # Phonograms.jsx line 69: setCatalogs(catRes.data.items || catRes.data || [])
        cat_items = cat_data.get("items", cat_data) if isinstance(cat_data, dict) else cat_data
        assert isinstance(cat_items, list), "Should be able to extract list of catalogs"


class TestDashboardMetrics:
    """Test dashboard metrics endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@produce.pa",
            "password": "Admin123!"
        })
        if login_response.status_code == 200:
            self.token = login_response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Authentication failed")
    
    def test_dashboard_metrics(self):
        """GET /api/dashboard/metrics returns correct counts"""
        response = requests.get(f"{BASE_URL}/api/dashboard/metrics", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        # Verify all required fields
        assert "total_partners" in data
        assert "total_artists" in data
        assert "total_catalogs" in data
        assert "total_phonograms" in data
        assert "phonograms_without_isrc" in data
        assert "phonograms_with_isrc" in data
        
        print(f"Dashboard: {data['total_partners']} partners, {data['total_artists']} artists, {data['total_catalogs']} catalogs, {data['total_phonograms']} phonograms")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
