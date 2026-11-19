// ipfsHelper.js
window.uploadToIPFS = async (file) => {
    const PINATA_JWT = (window.APP_CONFIG && window.APP_CONFIG.PINATA_JWT) || "YOUR_PINATA_JWT_HERE";

    if (!PINATA_JWT || PINATA_JWT === "YOUR_PINATA_JWT_HERE") {
        alert("Missing Pinata JWT! Copy frontend/config.example.js to frontend/config.js and add your Pinata JWT.");
        throw new Error("Pinata JWT not configured");
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
            method: "POST",
            headers: { Authorization: `Bearer ${PINATA_JWT}` },
            body: formData,
        });
        const data = await response.json();
        return data.IpfsHash; // Return the IPFS Content Identifier (CID)
    } catch (error) {
        console.error("IPFS Error:", error);
    }
};
