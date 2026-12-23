package com.calibo.pulse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CaliboPulseApplication {
    public static void main(String[] args) {
        SpringApplication.run(CaliboPulseApplication.class, args);
    }
}
