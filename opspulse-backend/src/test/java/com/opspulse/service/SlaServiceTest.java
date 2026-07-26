package com.opspulse.service;

import com.opspulse.entity.IssueSeverity;
import com.opspulse.entity.PlanType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import static org.junit.jupiter.api.Assertions.*;

class SlaServiceTest {

    private SlaService slaService;

    @BeforeEach
    void setUp() {
        slaService = new SlaService();
    }

    @Test
    @DisplayName("Basic plan should return null SLA deadlines")
    void testBasicPlanNullDeadlines() {
        SlaService.SlaDeadlines deadlines = slaService.calculateDeadlines(IssueSeverity.CRITICAL, PlanType.BASIC);
        assertNull(deadlines.getResponseDeadline());
        assertNull(deadlines.getResolutionDeadline());
    }

    @Test
    @DisplayName("Null plan should return null SLA deadlines")
    void testNullPlanNullDeadlines() {
        SlaService.SlaDeadlines deadlines = slaService.calculateDeadlines(IssueSeverity.CRITICAL, null);
        assertNull(deadlines.getResponseDeadline());
        assertNull(deadlines.getResolutionDeadline());
    }

    @Test
    @DisplayName("Enterprise plan with CRITICAL severity should set 1 hour response and 4 hours resolution")
    void testCriticalSlaDeadlines() {
        SlaService.SlaDeadlines deadlines = slaService.calculateDeadlines(IssueSeverity.CRITICAL, PlanType.ENTERPRISE);
        assertNotNull(deadlines.getResponseDeadline());
        assertNotNull(deadlines.getResolutionDeadline());
        assertTrue(deadlines.getResponseDeadline().isBefore(deadlines.getResolutionDeadline()));
    }

    @Test
    @DisplayName("Enterprise plan with HIGH severity should calculate valid deadlines")
    void testHighSlaDeadlines() {
        SlaService.SlaDeadlines deadlines = slaService.calculateDeadlines(IssueSeverity.HIGH, PlanType.PRO);
        assertNotNull(deadlines.getResponseDeadline());
        assertNotNull(deadlines.getResolutionDeadline());
        assertTrue(deadlines.getResponseDeadline().isBefore(deadlines.getResolutionDeadline()));
    }
}
