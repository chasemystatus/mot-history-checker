import { getDeployStore } from "@netlify/blobs";

let cachedAccessToken = null;
let tokenExpiresAt = 0;

export default async function handler(request) {
  const registration = new URL(request.url).searchParams.get("registration");

  if (!registration || registration.trim() === "") {
    return Response.json(
      { error: "Please enter a registration." },
      { status: 400 },
    );
  }

  if (
    !process.env.DVSA_CLIENT_ID ||
    !process.env.DVSA_CLIENT_SECRET ||
    !process.env.DVSA_SCOPE ||
    !process.env.DVSA_TOKEN_URL ||
    !process.env.DVSA_API_KEY
  ) {
    return Response.json(
      {
        error:
          "MOT history is temporarily unavailable. Please try again later.",
      },
      { status: 500 },
    );
  }

  const tokenStore = getDeployStore("dvsa-token-cache");

  const storedTokenData = await tokenStore.get("current-token", {
    type: "json",
    consistency: "strong",
  });

  if (storedTokenData !== null && storedTokenData.expiresAt > Date.now()) {
    cachedAccessToken = storedTokenData.accessToken;
    tokenExpiresAt = storedTokenData.expiresAt;
  }

  if (!cachedAccessToken || Date.now() >= tokenExpiresAt) {
    const tokenBody = new URLSearchParams();
    tokenBody.set("grant_type", "client_credentials");
    tokenBody.set("client_id", process.env.DVSA_CLIENT_ID);
    tokenBody.set("client_secret", process.env.DVSA_CLIENT_SECRET);
    tokenBody.set("scope", process.env.DVSA_SCOPE);

    const tokenResponse = await fetch(process.env.DVSA_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: tokenBody,
    });

    if (!tokenResponse.ok) {
      return Response.json(
        {
          error:
            "MOT history is temporarily unavailable. Please try again later.",
        },
        { status: 502 },
      );
    }

    const tokenData = await tokenResponse.json();

    const tokenLifetimeSeconds = Number(tokenData.expires_in);

    if (!tokenData.access_token || !Number.isFinite(tokenLifetimeSeconds)) {
      return Response.json(
        {
          error:
            "MOT history is temporarily unavailable. Please try again later.",
        },
        { status: 502 },
      );
    }

    cachedAccessToken = tokenData.access_token;
    tokenExpiresAt = Date.now() + (tokenLifetimeSeconds - 60) * 1000;

    await tokenStore.setJSON("current-token", {
      accessToken: cachedAccessToken,
      expiresAt: tokenExpiresAt,
    });
  }

  const dvsaRegistration = registration.replaceAll(" ", "").toUpperCase();

  const vehicleUrl = new URL(
    `https://history.mot.api.gov.uk/v1/trade/vehicles/registration/${encodeURIComponent(dvsaRegistration)}`,
  );

  const vehicleResponse = await fetch(vehicleUrl, {
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "X-API-Key": process.env.DVSA_API_KEY,
    },
  });

  if (vehicleResponse.status === 404) {
    return Response.json(
      {
        error:
          "We couldn't find a vehicle for that registration. Please check and try again.",
      },
      { status: 404 },
    );
  }

  if (!vehicleResponse.ok) {
    return Response.json(
      {
        error:
          "MOT history is temporarily unavailable. Please try again later.",
      },
      { status: 502 },
    );
  }

  const vehicleData = await vehicleResponse.json();

  let tests = [];

  if (Array.isArray(vehicleData.motTests)) {
    tests = vehicleData.motTests;
  }

  const orderedMotTests = tests.toSorted(function (motTestA, motTestB) {
    return motTestB.completedDate.localeCompare(motTestA.completedDate);
  });

  const recentMotTests = orderedMotTests.slice(0, 3);

  return Response.json({
    registration: vehicleData.registration,
    make: vehicleData.make,
    model: vehicleData.model,
    tests: recentMotTests,
    recallStatus: vehicleData.hasOutstandingRecall,
  });
}
