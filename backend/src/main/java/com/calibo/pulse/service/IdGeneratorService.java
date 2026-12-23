package com.calibo.pulse.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class IdGeneratorService {

    @PersistenceContext
    private EntityManager em;

    public String nextId(String entityName, String idField, String prefix, int digits) {
        String jpql = "SELECT e." + idField + " FROM " + entityName + " e WHERE e." + idField + " LIKE :p";
        List<String> ids = em.createQuery(jpql, String.class)
            .setParameter("p", prefix + "%")
            .getResultList();
        int max = 0;
        for (String id : ids) {
            if (id != null && id.length() > prefix.length()) {
                String suffix = id.substring(prefix.length());
                try {
                    int n = Integer.parseInt(suffix);
                    if (n > max) max = n;
                } catch (NumberFormatException ignored) {}
            }
        }
        return prefix + String.format("%0" + digits + "d", max + 1);
    }
}
