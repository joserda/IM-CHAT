package com.example.imbackend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@MapperScan("com.example.imbackend.mapper")
@SpringBootApplication
public class ImBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(ImBackendApplication.class, args);
    }

}
