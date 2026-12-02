// Necessary Libraries
// (Works with Single Instruction, Multiple Data JSON (simdjson.cpp))
#include <emscripten/bind.h>
#include <emscripten/val.h>
#include <string>
#include <string_view>
#include "simdjson.h" 

using namespace emscripten;

// Accept raw memory pointer and length from React
val parseTakeout(uintptr_t bufferPtr, size_t length) {
    const char* jsonBuffer = reinterpret_cast<const char*>(bufferPtr);
    
    // Create an empty JavaScript array using Embind
    val results = val::array();
    size_t resultIndex = 0;

    simdjson::ondemand::parser parser;
    simdjson::ondemand::document doc;
    
    // Initialize the parser over memory block
    auto error = parser.iterate(jsonBuffer, length, length + simdjson::SIMDJSON_PADDING).get(doc);
    if (error) {
        return results; // Return empty if parsing fails
    }

    // Iterate through the root JSON array
    for (auto element : doc) {
        // --- 1. Filtering Logic ---
        bool isAd = false;
        auto details = element["details"];
        if (!details.error()) {
            for (auto detail : details) {
                std::string_view name;
                if (!detail["name"].get(name) && name == "From Google Ads") {
                    isAd = true;
                    break; 
                }
            }
        }
        
        if (isAd) continue; // Drop ads immediately, saving memory

        // Extraction & Handoff Logic
        // Create a native JavaScript Object
        val entry = val::object(); 
        std::string_view title, titleUrl, timeStr;
        
        // Get video title, url (PK), and time when watched
        if (!element["title"].get(title)) {
            entry.set("title", std::string(title));
        }
        if (!element["titleUrl"].get(titleUrl)) {
            entry.set("titleUrl", std::string(titleUrl));
        }
        if (!element["time"].get(timeStr)) {
            entry.set("time", std::string(timeStr));
        }

        // Extract channel name from the first subtitle object
        auto subtitles = element["subtitles"];
        if (!subtitles.error()) {
            for (auto sub : subtitles) {
                std::string_view channelName;
                if (!sub["name"].get(channelName)) {
                    entry.set("channelName", std::string(channelName));
                    break; 
                }
            }
        }

        // Push the completed JavaScript object into the JavaScript array
        results.set(resultIndex++, entry);
    }

    return results;
}

// Expose the function to JavaScript via Embind
EMSCRIPTEN_BINDINGS(takeout_module) {
    function("parseTakeout", &parseTakeout);
}