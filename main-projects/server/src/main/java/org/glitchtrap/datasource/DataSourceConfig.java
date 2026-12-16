package org.glitchtrap.datasource;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class DataSourceConfig {

    @Value("${DB_HOST:localhost}")
    private String primaryHost;
    @Value("${DB_PORT:5432}")
    private String primaryPort;
    @Value("${DB_NAME:glitchtrap_db}")
    private String dbName;
    @Value("${DB_USER}")
    private String dbUser;
    @Value("${DB_PASSWORD}")
    private String dbPassword;
    @Value("${DB_POOL_SIZE:20}")
    private int primaryPoolSize;

    @Value("${DB_REPLICA_HOST:${DB_HOST:localhost}}")
    private String replicaHost;
    @Value("${DB_REPLICA_PORT:${DB_PORT:5432}}")
    private String replicaPort;
    @Value("${DB_REPLICA_USER:${DB_USER}}")
    private String replicaUser;
    @Value("${DB_REPLICA_PASSWORD:${DB_PASSWORD}}")
    private String replicaPassword;
    @Value("${DB_REPLICA_POOL_SIZE:20}")
    private int replicaPoolSize;

    @Bean
    public DataSource primaryDataSource() {
        return buildDataSource(primaryHost, primaryPort, dbUser, dbPassword, primaryPoolSize, "primary-pool");
    }

    @Bean
    public DataSource replicaDataSource() {
        return buildDataSource(replicaHost, replicaPort, replicaUser, replicaPassword, replicaPoolSize, "replica-pool");
    }

    @Bean
    @Primary
    public DataSource routingDataSource(DataSource primaryDataSource, DataSource replicaDataSource) {
        RoutingDataSource routingDataSource = new RoutingDataSource();

        Map<Object, Object> targetDataSources = new HashMap<>();
        targetDataSources.put(DataSourceType.PRIMARY, primaryDataSource);
        targetDataSources.put(DataSourceType.REPLICA, replicaDataSource);

        routingDataSource.setTargetDataSources(targetDataSources);
        routingDataSource.setDefaultTargetDataSource(primaryDataSource);
        routingDataSource.afterPropertiesSet();

        return routingDataSource;
    }

    private DataSource buildDataSource(String host, String port, String user, String password, int poolSize, String poolName) {
        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setDriverClassName("org.postgresql.Driver");
        dataSource.setJdbcUrl("jdbc:postgresql://" + host + ":" + port + "/" + dbName);
        dataSource.setUsername(user);
        dataSource.setPassword(password);
        dataSource.setMaximumPoolSize(poolSize);
        dataSource.setMinimumIdle(5);
        dataSource.setConnectionTimeout(30000);
        dataSource.setPoolName(poolName);
        return dataSource;
    }
}
