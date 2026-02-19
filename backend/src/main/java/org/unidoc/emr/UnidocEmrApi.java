package org.unidoc.emr;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@EnableScheduling
@SpringBootApplication
@EnableTransactionManagement
public class UnidocEmrApi extends SpringBootServletInitializer {

  protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
    return application.sources(UnidocEmrApi.class);
  }

  public static void main(String[] args) {
    SpringApplication.run(UnidocEmrApi.class, args);
  }

  @EventListener(ApplicationReadyEvent.class)
  public void onReady() {
    System.out.println("UNIDOC EMR API running"
        + (SERVER_PORT != 0 ? (" on PORT " + SERVER_PORT) : "") + " 🚀");
  }

  private static int SERVER_PORT;

  @Value("${server.port}")
  public void setServerPort(int port) {
    SERVER_PORT = port;
  }
}
