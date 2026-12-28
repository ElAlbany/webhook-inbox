import http from "k6/http";
import { check } from "k6";

export const options = {
  scenarios: {
    webhook_load: {
      executor: "constant-arrival-rate",
      rate: 1000,
      timeUnit: "1s",
      duration: "60s",
      preAllocatedVUs: 50,
      maxVUs: 200,
    },
  },
};
const BASE_URL = __ENV.BASE_URL || "http://host.docker.internal:5000";
const WEBHOOK_TOKEN = __ENV.WEBHOOK_TOKEN;

if (!WEBHOOK_TOKEN) {
  throw new Error("WEBHOOK_TOKEN environment variable is required");
}

export default function () {
  const url = `${BASE_URL}/api/webhooks/incoming/${WEBHOOK_TOKEN}`;

  const payload = {
    event: "payment.completed",
    paymentId: `pay_${__VU}_${__ITER}`,
    amount: 150,
    currency: "USD",
  };

  const params = {
    headers: {
      "Content-Type": "application/json",
    },
  };

  const response = http.post(url, JSON.stringify(payload), params);

  check(response, {
    "status is 202": (r) => r.status === 202,
  });
}
