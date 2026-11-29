const motCheckForm = document.querySelector("#mot-check-form");
const requestStatus = document.querySelector("#status");
const registrationInput = document.querySelector("#registration-input");
const vehicleDetails = document.querySelector("#output");
const vehicleRegistration = document.querySelector("#vehicle-registration");
const vehicleMake = document.querySelector("#vehicle-make");
const vehicleModel = document.querySelector("#vehicle-model");
const motTests = document.querySelector("#mot-tests");
const noTests = document.querySelector("#no-tests");
const recallMessage = document.querySelector("#recall-status");

async function handleSubmit(event) {
  event.preventDefault();

  const registration = registrationInput.value.trim().toUpperCase();

  if (registration === "") {
    requestStatus.textContent = "Enter a registration number.";
    return;
  }

  vehicleDetails.hidden = true;
  motTests.textContent = "";

  requestStatus.textContent = `Checking MOT history for ${registration}...`;

  const motHistoryUrl = new URL(
    "/.netlify/functions/mot-history",
    window.location.origin,
  );
  motHistoryUrl.searchParams.set("registration", registration);

  let motResponse;

  try {
    motResponse = await fetch(motHistoryUrl);
  } catch (error) {
    requestStatus.textContent =
      "We couldn't get a response from the MOT history service. Please try again.";
    return;
  }

  const motData = await motResponse.json();

  if (!motResponse.ok) {
    requestStatus.textContent = motData.error;
    return;
  }

  if (motData.tests.length === 0) {
    noTests.hidden = false;
  } else {
    noTests.hidden = true;
  }

  if (motData.recallStatus === "Yes") {
    recallMessage.hidden = false;
  } else {
    recallMessage.hidden = true;
  }

  vehicleRegistration.textContent = motData.registration;
  vehicleMake.textContent = motData.make;
  vehicleModel.textContent = motData.model;
  vehicleDetails.hidden = false;
  requestStatus.textContent = "";

  for (let i = 0; i < motData.tests.length; i++) {
    const motTest = motData.tests[i];

    const listItem = document.createElement("li");
    listItem.classList.add("mot-result");

    const motDate = document.createElement("p");
    const testDate = new Date(motTest.completedDate);
    // Display UK dates in local time (GMT/BST), in line with GOV.UK's frontend approach.
    const formattedDate = testDate.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Europe/London",
    });
    motDate.textContent = formattedDate;
    motDate.classList.add("mot-test-date");
    listItem.appendChild(motDate);

    const motResult = document.createElement("p");
    motResult.textContent = motTest.testResult;
    motResult.classList.add("mot-status");

    if (motTest.testResult === "PASSED") {
      motResult.classList.add("mot-status--passed");
    } else if (motTest.testResult === "FAILED") {
      motResult.classList.add("mot-status--failed");
    }

    listItem.appendChild(motResult);

    const odometerReading = document.createElement("p");
    odometerReading.textContent = `${motTest.odometerValue} ${motTest.odometerUnit}`;
    odometerReading.classList.add("mot-odometer");
    listItem.appendChild(odometerReading);

    motTests.appendChild(listItem);
  }
}

motCheckForm.addEventListener("submit", handleSubmit);
