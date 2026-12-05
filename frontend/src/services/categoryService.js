import { apiRequest } from "./api";

async function getCategories(type = "") {
  const query = type
    ? `?type=${encodeURIComponent(type)}`
    : "";

  return apiRequest(`/categories${query}`);
}

async function createCategory(categoryData) {
  return apiRequest("/categories", {
    method: "POST",
    body: JSON.stringify(categoryData),
  });
}

async function updateCategory(categoryId, categoryData) {
  return apiRequest(`/categories/${categoryId}`, {
    method: "PATCH",
    body: JSON.stringify(categoryData),
  });
}

async function deleteCategory(categoryId) {
  return apiRequest(`/categories/${categoryId}`, {
    method: "DELETE",
  });
}

export {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};