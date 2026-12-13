import { saveLocalPortfolioRecord, getLocalPortfolioRecord } from './storage';

const API_BASE = '/api';
const REQUEST_TIMEOUT_MS = 12000;

const fetchWithTimeout = async (url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

export const api = {
  async getHealth() {
    try {
      const res = await fetchWithTimeout(`${API_BASE}/health`);
      return await res.json();
    } catch (err) {
      return { status: 'fallback', message: 'Local mode active' };
    }
  },

  async getPortfolio(slug) {
    if (!slug) return null;
    const cleanSlug = slug.toLowerCase().trim();
    let backendError = null;

    // 1. Attempt to fetch from Backend API (Supabase / server persistent storage)
    try {
      const res = await fetchWithTimeout(`${API_BASE}/portfolios/${encodeURIComponent(cleanSlug)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.data) {
          saveLocalPortfolioRecord(data);
          return data;
        }
      } else if (res.status === 404) {
        // Fallback check before concluding 404
        const local = getLocalPortfolioRecord(cleanSlug);
        if (local) return local;
        return null;
      } else {
        backendError = new Error(`Server returned status ${res.status}`);
      }
    } catch (err) {
      backendError = err;
      console.warn('Backend API unreachable, checking persistent local registry:', err.message);
    }

    // 2. Fallback to client-side storage registry (same browser)
    const local = getLocalPortfolioRecord(cleanSlug);
    if (local && local.data) {
      return local;
    }

    if (backendError) {
      throw new Error(
        backendError.name === 'AbortError'
          ? 'Request timed out on slow connection. Please try again.'
          : 'Unable to reach portfolio server. Please check your connection and try again.'
      );
    }

    return null;
  },

  async publishPortfolio({ slug, title, data, templateId, ownerToken }) {
    if (!slug || !data) return { success: false, error: 'Missing portfolio data' };
    const cleanSlug = slug.toLowerCase().trim();

    const record = {
      slug: cleanSlug,
      title: title || `${data.personal?.fullName || 'Personal'} Portfolio`,
      data,
      template_id: templateId || data.templateId || 'modern-professional',
      owner_token: ownerToken,
      is_published: true,
      updated_at: new Date().toISOString(),
    };

    // Save in local registry immediately so the link works without delay
    saveLocalPortfolioRecord(record);

    // Attempt to persist to database/backend
    try {
      const res = await fetchWithTimeout(`${API_BASE}/portfolios/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: cleanSlug, title, data, templateId, ownerToken }),
      });
      if (res.ok) {
        const json = await res.json();
        return { ...json, syncedOnline: true };
      }
      return {
        success: true,
        syncedOnline: false,
        message: 'Saved locally, but server sync returned an error.',
        portfolio: record,
      };
    } catch (err) {
      console.warn('Backend sync deferred, saved to persistent local storage:', err.message);
      return {
        success: true,
        syncedOnline: false,
        message: 'Saved locally, but could not reach server.',
        portfolio: record,
      };
    }
  },

  async unpublishPortfolio(slug, ownerToken) {
    if (!slug) return;
    try {
      await fetchWithTimeout(`${API_BASE}/portfolios/${encodeURIComponent(slug)}/unpublish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerToken }),
      });
    } catch (err) {
      console.warn('Unpublish API warning:', err);
    }
  },

  async deletePortfolio(slug, ownerToken) {
    if (!slug) return;
    try {
      await fetchWithTimeout(`${API_BASE}/portfolios/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerToken }),
      });
    } catch (err) {
      console.warn('Delete API warning:', err);
    }
  },
};
