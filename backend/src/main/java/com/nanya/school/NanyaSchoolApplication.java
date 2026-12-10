package com.nanya.school;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class NanyaSchoolApplication {

	public static void main(String[] args) {
		SpringApplication.run(NanyaSchoolApplication.class, args);
	}

}
