
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "API request failed.");
  }

  return data;
}

// Get RFQs for logged-in user
export async function getRFQs() {
  const data = await apiRequest("/rfqs");
  return data.rfqs || [];
}

// Get one RFQ
export async function getRFQ(id) {
  const data = await apiRequest(`/rfqs/${id}`);
  return data.rfq;
}

// Get active registered vendors
export async function getActiveVendors() {
  const data = await apiRequest("/vendors?status=Active");
  return data.vendors || [];
}

// Create a new RFQ
export async function createRFQ(rfqData) {
  return apiRequest("/rfqs", {
    method: "POST",
    body: JSON.stringify(rfqData),
  });
}

// Close an RFQ
export async function closeRFQ(id) {
  return apiRequest(`/rfqs/${id}/close`, {
    method: "PATCH",
  });
}
