package com.lyricverse.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import java.util.Map;

@RestController
@RequestMapping("/api/genai")
public class GenAiGatewayController {

    private final RestTemplate restTemplate;

    @Value("${fastapi.service.url}")
    private String fastApiUrl;

    public GenAiGatewayController(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @PostMapping("/translate")
    public ResponseEntity translate(@RequestBody Map<String, Object> payload) {
        return forwardToFastApi("/api/ai/translate", payload);
    }

    @PostMapping("/explain")
    public ResponseEntity explain(@RequestBody Map<String, Object> payload) {
        return forwardToFastApi("/api/ai/explain", payload);
    }

    @PostMapping("/mood")
    public ResponseEntity analyzeMood(@RequestBody Map<String, Object> payload) {
        return forwardToFastApi("/api/ai/mood", payload);
    }

    @PostMapping("/transliterate")
    public ResponseEntity transliterate(@RequestBody Map<String, Object> payload) {
        return forwardToFastApi("/api/ai/transliterate", payload);
    }

    
    @PostMapping("/vocal-coach")
    public ResponseEntity vocalCoach(@RequestBody Map<String, Object> payload) {
        return forwardToFastApi("/api/ai/vocal-coach", payload);
    }

    
    @PostMapping("/sing-tamil")
    public ResponseEntity<byte[]> singTamil(@RequestBody Map<String, Object> payload) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        var entity = new HttpEntity<>(payload, headers);
        return restTemplate.postForEntity(fastApiUrl + "/api/ai/sing-tamil", entity, byte[].class);
    }

    private ResponseEntity forwardToFastApi(String path, Map<String, Object> payload) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        var entity = new HttpEntity<>(payload, headers);
        return restTemplate.postForEntity(fastApiUrl + path, entity, Map.class);
    }
}
