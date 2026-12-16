package org.glitchtrap.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Nyalain @Scheduled - dipakai NotificationCheckScheduler buat polling berkala YouTube/Twitch. */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
