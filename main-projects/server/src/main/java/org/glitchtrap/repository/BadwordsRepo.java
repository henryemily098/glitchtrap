package org.glitchtrap.repository;

import org.glitchtrap.model.Badwords;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BadwordsRepo extends JpaRepository<Badwords, Long> {
    List<Badwords> findByGuildId(String guildId);
    boolean existsByGuildIdAndWord(String guildId, String word);
    Optional<Badwords> findByGuildIdAndWord(String guildId, String word);
    void deleteByGuildIdAndWord(String guildId, String word);
    void deleteByGuildId(String guildId);
}