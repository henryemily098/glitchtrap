package org.glitchtrap.dto;

import java.util.List;

/**
 * Request body buat POST /api/v1/welcome/{id}/autorole. Dulu endpoint ini
 * cuma nerima List<String> autoRoles mentah - sekarang dibungkus record ini
 * supaya bisa sekalian bawa toggle enable lokal tab Role Assign
 * (roleAssignEnabled), tanpa perlu bikin endpoint terpisah cuma buat 1 boolean.
 */
public record AutoRoleUpdateRequest(List<String> autoRoles, Boolean roleAssignEnabled) {
}
