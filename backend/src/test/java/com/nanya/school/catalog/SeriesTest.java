package com.nanya.school.catalog;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.user.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SeriesTest {

    private static Level level(long id, String code) {
        Level l = new Level();
        l.setId(id);
        l.setCode(code);
        return l;
    }

    private static final Level SECONDE = level(1, "2ND");
    private static final Level PREMIERE = level(2, "1ER");

    private static Course course(Level level, String series) {
        Course c = new Course();
        c.setLevel(level);
        c.setSeries(series);
        return c;
    }

    private static User student(Level level, String series) {
        User u = new User();
        u.setLevel(level);
        u.setSeries(series);
        return u;
    }

    @Test
    void studentSeesOwnSeriesAndCommonCourses() {
        User c = student(PREMIERE, "C");
        assertThat(Series.concerns(course(PREMIERE, "C"), c)).isTrue();
        assertThat(Series.concerns(course(PREMIERE, null), c)).isTrue();
        assertThat(Series.concerns(course(PREMIERE, "A4"), c)).isFalse();
        assertThat(Series.concerns(course(SECONDE, "CD"), c)).isTrue();
        assertThat(Series.concerns(course(PREMIERE, "A4"), student(PREMIERE, null))).isTrue();
    }

    @Test
    void programIsLimitedToTheLevelAndSeries() {
        User c = student(PREMIERE, "C");
        assertThat(Series.inProgramOf(course(PREMIERE, "C"), c)).isTrue();
        assertThat(Series.inProgramOf(course(PREMIERE, null), c)).isTrue();
        assertThat(Series.inProgramOf(course(PREMIERE, "A4"), c)).isFalse();
        assertThat(Series.inProgramOf(course(SECONDE, "CD"), c)).isFalse();
        assertThat(Series.inProgramOf(course(PREMIERE, "C"), student(null, null))).isFalse();
    }

    @Test
    void seriesIsCheckedAgainstTheLevel() {
        assertThat(Series.check(" cd ", SECONDE)).isEqualTo("CD");
        assertThat(Series.check("", SECONDE)).isNull();
        assertThatThrownBy(() -> Series.check("C", SECONDE)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> Series.check("A4", level(3, "6E"))).isInstanceOf(BadRequestException.class);
    }

    @Test
    void changingLevelClearsASeriesThatNoLongerExists() {
        User u = student(SECONDE, "CD");
        u.setLevel(PREMIERE);
        assertThat(u.getSeries()).isNull();
        User a4 = student(SECONDE, "A4");
        a4.setLevel(PREMIERE);
        assertThat(a4.getSeries()).isEqualTo("A4");
    }
}
