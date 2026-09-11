package com.nexlift.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class NexLiftApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(NexLiftApiApplication.class, args);
    }
}
