import { apiRequest } from "./api";

async function getCategories(type = "") {
  const query = type
    ? `?type=${encodeURIComponent(type)}`
    : "";

  return apiRequest(`/categories${query}`);
}

async function createCategory(categoryData) {
  return apiRequest("/admin/categories", {
    method: "POST",
    body: JSON.stringify(categoryData),
  });
}

async function updateCategory(categoryId, name) {
  return apiRequest(`/admin/categories/${categoryId}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
}

async function deleteCategory(categoryId) {
  return apiRequest(`/admin/categories/${categoryId}`, {
    method: "DELETE",
  });
}

export {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};