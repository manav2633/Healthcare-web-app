package org.unidoc.emr.utils;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.text.ParseException;
import java.util.concurrent.TimeUnit;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Component;

@Component
public class OtpLimiter {

  public final int OTP_COUNT_LIMIT = 3;
  public final int OTP_RESET_DURATION_MINS = 24 * 60;

  @Autowired
  private ApplicationContext appContext;

  public boolean shouldSendOtp(String username, String otp) {
    DataSource ds = (DataSource) appContext.getBean("dataSource");

    try (Connection conn = ds.getConnection()) {
      conn.setAutoCommit(false);
      PreparedStatement stmt = conn.prepareStatement(
          "SELECT * FROM users WHERE username = ? FOR UPDATE",
          ResultSet.TYPE_SCROLL_SENSITIVE, ResultSet.CONCUR_UPDATABLE);
      stmt.setString(1, username);
      ResultSet results = stmt.executeQuery();
      if (!results.next()) {
        return false;
      }

      String otpFromDb = results.getString("otp");
      int otpCount = results.getInt("otp_count");
      Long otpTimestamp = results.getLong("otp_timestamp");

      if (otpTimestamp == null
          || minutesElapsedSince(otpTimestamp) >= OTP_RESET_DURATION_MINS) {
        results.updateString("otp", otp);
        results.updateInt("otp_count", 1);
        results.updateLong("otp_timestamp", System.currentTimeMillis());
      } else if (otpCount < OTP_COUNT_LIMIT) {
        results.updateString("otp", otp);
        results.updateInt("otp_count", otpCount + 1);
      } else {
        conn.rollback();
        return false;
      }

      results.updateRow();
      conn.commit();
      return true;
    } catch (Exception ex) {
      System.err.println("--- Caught error in OTP limiter ---");
      ex.printStackTrace();
      System.err.println("--- x ---");
      return false;
    }

  }

  public long minutesElapsedSince(Long timestamp) throws ParseException {
    return TimeUnit.MILLISECONDS.toMinutes(System.currentTimeMillis() - timestamp);
  }

  public boolean shouldSendForgotOtp(String username, String otp) {
    DataSource ds = (DataSource) appContext.getBean("dataSource");

    try (Connection conn = ds.getConnection()) {
      conn.setAutoCommit(false);
      PreparedStatement stmt = conn.prepareStatement(
          "SELECT * FROM users WHERE username = ? FOR UPDATE",
          ResultSet.TYPE_SCROLL_SENSITIVE, ResultSet.CONCUR_UPDATABLE);
      stmt.setString(1, username);
      ResultSet results = stmt.executeQuery();
      if (!results.next()) {
        return false;
      }

      String otpFromDb = results.getString("forgot_otp");
      int otpCount = results.getInt("forgot_otp_count");
      Long otpTimestamp = results.getLong("forgot_otp_timestamp");

      if (otpTimestamp == null
          || minutesElapsedSince(otpTimestamp) >= OTP_RESET_DURATION_MINS) {
        results.updateString("forgot_otp", otp);
        results.updateInt("forgot_otp_count", 1);
        results.updateLong("forgot_otp_timestamp", System.currentTimeMillis());
      } else if (otpCount < OTP_COUNT_LIMIT) {
        results.updateString("forgot_otp", otp);
        results.updateInt("forgot_otp_count", otpCount + 1);
      } else {
        conn.rollback();
        return false;
      }

      results.updateRow();
      conn.commit();
      return true;
    } catch (Exception ex) {
      System.err.println("--- Caught error in OTP limiter ---");
      ex.printStackTrace();
      System.err.println("--- x ---");
      return false;
    }
  }

  public boolean shouldSendRegisterOtp(String mobile, String otp) {
    DataSource ds = (DataSource) appContext.getBean("dataSource");

    try (Connection conn = ds.getConnection()) {
      conn.setAutoCommit(false);
      PreparedStatement stmt = conn.prepareStatement(
          "SELECT * FROM temp_candidates WHERE mobile = ? FOR UPDATE",
          ResultSet.TYPE_SCROLL_SENSITIVE, ResultSet.CONCUR_UPDATABLE);
      stmt.setString(1, mobile);
      ResultSet results = stmt.executeQuery();
      if (!results.next()) {
        return false;
      }

      String otpFromDb = results.getString("otp");
      int otpCount = results.getInt("otp_count");
      Long otpTimestamp = results.getLong("otp_timestamp");
      if (otpTimestamp == null
          || minutesElapsedSince(otpTimestamp) >= OTP_RESET_DURATION_MINS) {
        results.updateString("otp", otp);
        results.updateInt("otp_count", 1);
        results.updateLong("otp_timestamp", System.currentTimeMillis());
      } else if (otpCount < OTP_COUNT_LIMIT) {
        results.updateString("otp", otp);
        results.updateInt("otp_count", otpCount + 1);
      } else {
        conn.rollback();
        return false;
      }

      results.updateRow();
      conn.commit();
      return true;
    } catch (Exception ex) {
      System.err.println("--- Caught error in OTP limiter ---");
      ex.printStackTrace();
      System.err.println("--- x ---");
      return false;
    }

  }

  public boolean shouldSendEmailOtp(String username, String otp) {
    DataSource ds = (DataSource) appContext.getBean("dataSource");

    try (Connection conn = ds.getConnection()) {
      conn.setAutoCommit(false);
      PreparedStatement stmt = conn.prepareStatement(
          "SELECT * FROM users WHERE username = ? FOR UPDATE",
          ResultSet.TYPE_SCROLL_SENSITIVE, ResultSet.CONCUR_UPDATABLE);
      stmt.setString(1, username);
      ResultSet results = stmt.executeQuery();
      if (!results.next()) {
        return false;
      }

      String otpFromDb = results.getString("email_otp");
      int otpCount = results.getInt("email_otp_count");
      Long otpTimestamp = results.getLong("email_otp_timestamp");
      if (otpTimestamp == null || minutesElapsedSince(otpTimestamp) >= 2) {
        results.updateString("email_otp", otp);
        results.updateInt("email_otp_count", 1);
        results.updateLong("email_otp_timestamp", System.currentTimeMillis());
      } else if (otpCount < 1) {
        results.updateString("email_otp", otp);
        results.updateInt("email_otp_count", otpCount + 1);
      } else {
        conn.rollback();
        return false;
      }

      results.updateRow();
      conn.commit();
      return true;
    } catch (Exception ex) {
      System.err.println("--- Caught error in OTP limiter ---");
      ex.printStackTrace();
      System.err.println("--- x ---");
      return false;
    }

  }
}
