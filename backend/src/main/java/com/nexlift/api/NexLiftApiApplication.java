package com.nexlift.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableCaching
@EnableScheduling // la limpieza periódica de RateLimitFilter
public class NexLiftApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(NexLiftApiApplication.class, args);
    }
}
