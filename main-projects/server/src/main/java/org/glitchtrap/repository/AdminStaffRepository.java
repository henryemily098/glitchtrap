package org.glitchtrap.repository;

import org.glitchtrap.model.AdminStaff;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AdminStaffRepository extends JpaRepository<AdminStaff, String> {
    List<AdminStaff> findAllByOrderByAssignedAtAsc();
}
