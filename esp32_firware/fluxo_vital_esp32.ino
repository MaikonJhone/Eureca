#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "NOME_DO_WIFI";
const char* password = "SENHA_DO_WIFI";

// Substitua pelo IP do computador onde o server.js está rodando
const char* serverUrl = "http://192.168.X.X:3000/api/maquete";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi conectado!");
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    // Exemplo de dados simulados ou lidos de sensores
    String httpRequestData = "{\"hospital_id\":\"fluxo-vital\",\"pessoasAguardando\":25,\"tempoEsperaMin\":30}";

    int httpResponseCode = http.POST(httpRequestData);

    if (httpResponseCode > 0) {
      Serial.printf("Código de resposta: %d\n", httpResponseCode);
    } else {
      Serial.printf("Erro no envio: %s\n", http.errorToString(httpResponseCode).c_str());
    }

    http.end();
  }
  
  // Envia a cada 10 segundos (exemplo)
  delay(10000); 
}